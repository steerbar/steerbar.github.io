# Límites conocidos

Lo que todavía no hace, y con qué hay que tener cuidado.

- La tarjeta y el menú junto al reloj están en español e inglés. Cambiar el idioma de Steerbar conserva los mensajes, las órdenes y los nombres tal como llegan; la descripción de un plugin sale en tu idioma solo si quien lo hizo la ha traducido. Las ventanas de Claude y de ChatGPT se han probado en español y en inglés.
- De Claude no ve Cowork. De los proyectos y la nube, solo lo que haya abierto en su ventana.
- Del chat normal de ChatGPT no ve las imágenes, y sus tokens son una estimación.
- El plugin de Hermes 1.1 necesita el servicio local del perfil y el Python que instala Hermes. Con el servicio cerrado puedes seguir leyendo. Los permisos permanentes, las operaciones por lotes y los avisos que no se pueden enseñar enteros se resuelven en Hermes.
- El plan sale cuando el agente hace uno. Si no lo hay, en su lugar salen las últimas acciones.
- La voz que te lee no sabe chino ni japonés, y puede decir raro un nombre, unas siglas o una palabra suelta en otro idioma.
- Algunos juegos con antitrampas (Vanguard, EasyAntiCheat…) pueden sospechar de cualquier ventana puesta encima. Con esos, cierra Steerbar antes de jugar.
- Con un juego abierto como administrador, Windows puede no avisar de que has soltado la tecla del dictado. Úsala a toques: uno para empezar, otro para terminar y otro para mandar.
- Con un juego en pantalla completa exclusiva no se ve nada encima. Usa el modo ventana sin bordes.
- Si tu cuenta de Claude la gestiona una empresa, puede que los permisos solo se puedan contestar en Claude. Steerbar te lo dice.
- Si Claude Code sale a internet por un proxy (`HTTP_PROXY`), pon también `NO_PROXY=127.0.0.1`. Si no, lo que cuenta llega a través de otro programa y Steerbar no lo acepta.
- Con varias ventanas de terminal abiertas, de una sesión que aún no tiene nombre puede no saber en cuál está.
