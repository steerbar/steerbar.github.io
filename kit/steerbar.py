"""Para hacer un plugin de Steerbar en Python. Copia este archivo en la carpeta de tu plugin: no hay
que instalar nada más.

    from steerbar import Steerbar

    app = Steerbar()
    app.session('1', {'name': 'Arregla el inicio', 'status': 'busy'}, 'Voy a mirarlo.')

    @app.on('message')
    def message(session, text):
        app.session(session, {'status': 'idle'}, 'Me has dicho: ' + text)

    app.run()

Steerbar abre tu programa y habláis por líneas de JSON; este archivo pone las líneas. Cuenta cada
conversación entera las veces que quieras: a la app solo le va lo que cambia.
"""
import base64
import json
import os
import queue
import sys
import threading
import traceback

# Lo que se espera a que un mensaje se dé por entregado si tu función sigue trabajando con él
LONG = 1.5
# Sin noticias de la tarjeta durante este rato, lo que hayas pintado detrás se queda solo en la pantalla
LEASE = 3
# Si tu programa se vuelve a abrir, lo que pida no puede llamarse como algo que ya pidió antes
RUN = os.urandom(4).hex()


class Steerbar:
    def __init__(self):
        # Por la salida normal se habla con la app. Lo que apuntes con print va a registro.txt
        self._out, sys.stdout = sys.stdout.buffer, sys.stderr
        self._lock = threading.RLock()
        self._told, self._asked, self._ears, self._count, self._listed = {}, {}, {}, 0, None
        self._todo, self._frames = queue.Queue(), queue.Queue()
        # Lo que hacen los demás agentes, si tu plugin escucha: id → todo lo que se sabe de ella
        self.sessions = {}
        # Los permisos y las preguntas de los demás que esperan respuesta
        self.requests = {}
        line = sys.stdin.buffer.readline()
        if not line:
            sys.exit(0)
        hello = json.loads(line)
        # Donde puedes guardar lo tuyo. Tu carpeta no la toques: si cambia, la persona tiene que darla
        # por buena otra vez.
        self.data = hello['data']
        self.version = hello['version']
        # En qué idioma está la tarjeta: 'es', 'en'… Es siempre el de ahora: si la persona lo cambia, te
        # avisa 'language'.
        self.language = hello['language']
        threading.Thread(target=self._read, daemon=True).start()
        threading.Thread(target=self._work, daemon=True).start()
        threading.Thread(target=self._paint, daemon=True).start()

    # ---------- Si traes un agente ----------

    def session(self, id, state=None, said=''):
        """Cuenta cómo está una conversación. Todo es opcional: lo que no digas, Steerbar lo deduce.

        `state` puede llevar name, project, cwd, model, status ('idle', 'busy' o 'waiting'), tasks,
        tools, agents, context y pace. `said` es lo último que ha escrito tu agente, entero.
        """
        with self._lock:
            fresh = id not in self._told
            told = self._told.setdefault(id, {'set': {}, 'said': ''})
            new = {name: value for name, value in (state or {}).items() if name not in told['set'] or told['set'][name] != value}
            talks = bool(said) and said != told['said']
            if not (fresh or new or talks):
                return
            news = {'type': 'session', 'id': id, 'set': new}
            if talks:
                news['said'] = told['said'] = said
            # Una copia: si luego cambias la tuya, tiene que notarse la diferencia
            told['set'].update(json.loads(json.dumps(new)))
            self._tell(news)

    def bye(self, id):
        """Esa conversación se ha cerrado"""
        with self._lock:
            if self._told.pop(id, None):
                self._tell({'type': 'bye', 'id': id})

    def only(self, open):
        """Cierra las que no estén en la lista"""
        with self._lock:
            for id in set(self._told) - set(open):
                self.bye(id)

    def ask(self, session, request, id=None):
        """Pide permiso o pregunta algo, y espera la respuesta. Hace falta "can": ["ask"].

            answer = app.ask('1', {'tool': 'Bash', 'input': {'command': 'npm test'}})
            if answer and answer['action'] == 'once': ...

        Devuelve None si ya no hace falta o no se ha podido enseñar. Una acción 'app' es que la persona
        prefiere contestar en tu agente.
        """
        with self._lock:
            self._count += 1
            id = id or f'p{RUN}-{self._count}'
            wait = self._asked[id] = queue.Queue()
            self._tell({'type': 'ask', 'session': session, 'id': id, 'request': request})
        return wait.get()

    def closed(self, id):
        """Ese permiso o esa pregunta ya se ha resuelto en otra parte"""
        with self._lock:
            wait = self._asked.pop(id, None)
            if wait:
                self._tell({'type': 'closed', 'id': id, 'by': 'app'})
                wait.put(None)

    def image(self, session, data, id=None, mime='image/png', tool=''):
        """Enseña una captura. `data` son los bytes de la imagen."""
        with self._lock:
            self._count += 1
            self._tell({'type': 'image', 'session': session, 'id': id or f'i{RUN}-{self._count}', 'mime': mime, 'tool': tool, 'data': base64.b64encode(data).decode()})

    def usage(self, limits):
        """Lo gastado de tu cuenta: [{'kind': 'five_hour' o 'seven_day', 'percentUsed': 40, 'resetsAt': '2027-01-01T10:00:00Z'}]"""
        self._tell({'type': 'usage', 'limits': limits})

    # ---------- Si tienes páginas ----------

    def pages(self, pages, new='', folder=''):
        """Las páginas que tienes, para la lista de la tarjeta y en ese orden. Al pulsar una se abre en una ventana
        aparte, y lo que haya que hacer con ella te llega a 'page'. Repetir lo mismo no cuesta nada.

        De cada una: id, title, note (sus primeras palabras), at (cuándo se cambió, en milisegundos) y version (algo
        que cambie cuando cambie su texto). `new` es lo que pone en el botón de empezar otra: sin él, no lo hay.
        `folder` es donde están, si son archivos.
        """
        news = json.dumps({'type': 'pages', 'new': new, 'folder': folder, 'pages': pages})
        with self._lock:
            if news != self._listed:
                self._listed = news
                self._tell(json.loads(news))

    # ---------- Lo que pasa ----------

    def on(self, what):
        """Avisa a tu función cuando pasa algo.

        De tu agente: 'message' (session, text), la persona le ha escrito; 'new' (text), quiere empezar
        una conversación, y puedes devolver su id. Si tu función falla, la tarjeta dice por qué.

        De los demás, si tu plugin escucha: 'change' (conversación, lo que ha cambiado), 'gone'
        (conversación), 'request' (permiso o pregunta) y 'closed' (permiso o pregunta, quién la ha
        resuelto).

        De la tarjeta: 'language' (idioma), si la persona lo cambia. Lo que ya habías contado sigue como
        estaba hasta que lo vuelvas a contar.

        Si tu plugin pinta detrás de ella: 'backdrop' (dónde está), con hwnd, pid, skin, captured y pieces.
        Coloca lo tuyo, haz que salga en las capturas solo si captured es True, y devuelve True si ya se ve.
        Sin piezas, quítalo todo. Se le llama siempre desde el mismo hilo.

        Si tienes páginas: 'page' (lo que se te pide de una, con do y page). Devuelve la respuesta:
            open y save (text, version) → {'page': {id, title, text, version, at}}. Sin page, save es una nueva.
            attach (mime, data) → {'src': …}, cómo se nombra esa imagen en el texto. picture (src) → {'mime', 'data'}.
            close y delete → nada. En data, los bytes van en base64; los tuyos, como quieras.
        Si algo sale mal, lanza una excepción: la persona lee su mensaje.
        """
        def add(ear):
            self._ears.setdefault(what, []).append(ear)
            return ear
        return add

    def run(self):
        """Se queda escuchando hasta que Steerbar se cierra"""
        threading.Event().wait()

    def _tell(self, news):
        with self._lock:
            try:
                self._out.write(json.dumps(news, ensure_ascii=False).encode() + b'\n')
                self._out.flush()
            except OSError:
                os._exit(0)

    def _read(self):
        for line in sys.stdin.buffer:
            try:
                news = json.loads(line)
            except ValueError:
                continue
            if not isinstance(news, dict):
                continue
            if news['type'] == 'answer':
                # Aparte: quien la espera puede ser la función que está ocupando la cola
                with self._lock:
                    wait = self._asked.pop(news['request'], None)
                    if news['answer']:
                        self._tell({'type': 'closed', 'id': news['request'], 'by': 'steerbar'})
                if wait:
                    wait.put(news['answer'])
            elif news['type'] == 'backdrop':
                # Aparte también: si tarda en contestar, Steerbar da el plugin por colgado
                self._frames.put(news)
            else:
                if news['type'] == 'language':
                    # Ya, aunque una función tuya esté ocupando la cola: lo que cuente sale en el nuevo
                    self.language = news['language']
                self._todo.put(news)
        os._exit(0)

    def _work(self):
        while True:
            try:
                self._hear(self._todo.get())
            except Exception:
                traceback.print_exc()

    def _paint(self):
        frame = {'pieces': []}
        while True:
            try:
                frame = self._frames.get(timeout=LEASE if frame['pieces'] else None)
                while not self._frames.empty():
                    # Solo cuenta la última: las anteriores ya no son verdad
                    frame = self._frames.get()
            except queue.Empty:
                frame = {'hwnd': 0, 'pieces': []}
            ready = False
            try:
                ready = any([ear(frame) for ear in self._ears.get('backdrop', [])])
            except Exception:
                traceback.print_exc()
            self._tell({'type': 'backdrop', 'ready': ready, 'captured': frame.get('captured', False)})

    def _emit(self, what, *news):
        for ear in self._ears.get(what, []):
            try:
                ear(*news)
            except Exception:
                traceback.print_exc()

    def _deliver(self, news):
        kind, id, session = news['type'], news['id'], news.get('session')
        about = {'session': session, 'text': news['text']} if kind == 'message' else {'text': news['text']}
        done = threading.Event()
        lock = threading.Lock()

        def result(status, reason='', to=session):
            with lock:
                if not done.is_set():
                    done.set()
                    self._tell({'type': 'result', 'session': to, 'id': id, 'status': status, 'reason': reason})
        # Contestar puede llevarle un rato: el mensaje ya le ha llegado
        timer = threading.Timer(LONG, result, ['delivered'])
        timer.daemon = True
        timer.start()
        try:
            if not self._ears.get(kind):
                raise RuntimeError('este plugin no recibe mensajes')
            made = self._ears[kind][0](**about)
            result('delivered', to=session or (made if isinstance(made, str) else None))
        except Exception as e:
            traceback.print_exc()
            result('refused', str(e))
        timer.cancel()

    def _turn(self, news):
        ask = news.pop('ask')
        try:
            if not self._ears.get('page'):
                raise RuntimeError('este plugin no tiene páginas')
            made = self._ears['page'][0](news) or {}
            if isinstance(made.get('data'), (bytes, bytearray)):
                made = {**made, 'data': base64.b64encode(made['data']).decode()}
        except Exception as e:
            traceback.print_exc()
            made = {'error': str(e)}
        self._tell({'type': 'page', 'ask': ask, **made})

    def _hear(self, news):
        kind = news['type']
        if kind in ('message', 'new'):
            self._deliver(news)
        elif kind == 'page':
            self._turn(news)
        elif kind == 'language':
            self._emit('language', news['language'])
        elif kind == 'now':
            # Cómo está todo. Llega al empezar, y otra vez si te has quedado atrás
            now = {one['id'] for one in news['sessions']}
            for one in news['sessions']:
                self._change(one['id'], {**one['set'], 'online': one['online'], 'text': one['text']['add']})
            for id in set(self.sessions) - now:
                self._hear({'type': 'gone', 'session': id})
            asked = {one['id'] for one in news['requests']}
            for id in set(self.requests) - asked:
                self._hear({'type': 'closed', 'request': id, 'by': 'app'})
            for one in news['requests']:
                if one['id'] not in self.requests:
                    self._hear({'type': 'request', 'request': one})
        elif kind == 'session':
            self._change(news['session'], {**news['set'], 'online': news['online']})
        elif kind == 'text':
            # Los sitios vienen contados como los cuenta JavaScript, donde un emoji ocupa dos
            before = self.sessions.get(news['session'], {}).get('text', '').encode('utf-16-le')
            self._change(news['session'], {'text': before[:news['at'] * 2].decode('utf-16-le', 'ignore') + news['add']})
        elif kind == 'gone':
            one = self.sessions.pop(news['session'], None)
            if one:
                self._emit('gone', one)
        elif kind == 'request':
            self.requests[news['request']['id']] = news['request']
            self._emit('request', news['request'])
        elif kind == 'closed':
            one = self.requests.pop(news['request'], None)
            if one:
                self._emit('closed', one, news['by'])

    def _change(self, id, set):
        one = self.sessions.setdefault(id, {'id': id, 'text': ''})
        one.update(set)
        self._emit('change', one, set)
