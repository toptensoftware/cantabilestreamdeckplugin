var C = new Cantabile();
C.socketUrl = "ws://10.1.1.168:35007/api/socket/";
C.on('stateChanged', state => console.log(`STATE: ${state}`));
C.connect();
C.songStates.setMaxListeners(32);


