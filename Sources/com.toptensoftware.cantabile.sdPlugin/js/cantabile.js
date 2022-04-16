// Set default max listeners
Cantabile.EventEmitter.defaultMaxListeners = 64;

// Create Cantabile object
var C = new Cantabile();
C.socketUrl = "ws://localhost:35007/api/socket/";

// Connect
C.on('stateChanged', state => console.log(`STATE: ${state}`));
C.connect();

// Open objects
C.application.open();
C.songStates.open();
C.setList.open();
C.song.open();
C.bindings.open();

