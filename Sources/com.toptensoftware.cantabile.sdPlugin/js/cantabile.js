// Set default max listeners
Cantabile.EventEmitter.defaultMaxListeners = 64;

// Create Cantabile object
var C = new Cantabile();
C.on('stateChanged', state => console.log(`STATE: ${state}`));

// Open objects
C.application.open();
C.songStates.open();
C.setList.open();
C.song.open();
C.bindings.open();
C.commands.open();

function connectCantabile(host)
{
    // Disconnect, change host and reconnect
    C.disconnect();
    C.host = host;
    C.connect();
}


let bindingPoints = null;
let sourceBindingPoints = null;
let targetBindingPoints = null;
let portList = null;
let commandList = null;

C.on('connected', async function() {

    // Get list of available binding points
    bindingPoints = await C.bindings.availableBindingPoints();
    bindingPoints.sort((a, b) => a.displayName.localeCompare(b.displayName));
    sourceBindingPoints = bindingPoints.filter(x=>x.isSource);
    targetBindingPoints = bindingPoints.filter(x=>!x.isSource);

    // Notify
    C.emit('bindingPointsAvailable');

    // Build port list
    portList = bindingPoints.filter(x => x.name.startsWith("global.masterLevels.audioPort.") && x.isSource).map(function(x) {

        let name = x.name.substring(30);
        let direction = name.startsWith("in.") ? "in" : "out";
        name = name.substring(direction.length + 1);

        return { name, direction, bindingPoint: x.name }

    });

    // Notify
    C.emit('portListAvailable');
})

C.on('connected', async function() {

    // Get list of available commands
    commandList = await C.commands.availableCommands();
    C.emit('commandListAvailable');
})

C.on('disconnected', () => { 
    portList = null;
    commandList = null;
});

async function GetBindingPoints(kind)
{
    if (bindingPoints != null)
    {
        return Promise.resolve(forKind());
    }

    return new Promise((resolve, reject) => {

        function onBindingsAvailable()
        {
            resolve(forKind());
            C.off('bindingsAvailable', onBindingsAvailable);
        }

        C.on('bindingsAvailable', onBindingsAvailable);
    });

    function forKind()
    {
        if (kind == "source")
            return sourceBindingPoints;
        if (kind == "target")
            return targetBindingPoints;
        return bindingPoints;
    }
}

async function GetPortList()
{
    if (portList != null)
    {
        return Promise.resolve(portList);
    }


    return new Promise((resolve, reject) => {

        function onPortListAvailable()
        {
            resolve(portList);
            C.off('portListAvailable', onPortListAvailable);
        }

        C.on('portListAvailable', onPortListAvailable);
    });
}

async function GetCommandList()
{
    if (commandList != null)
    {
        return Promise.resolve(commandList);
    }


    return new Promise((resolve, reject) => {

        function onCommandListAvailable()
        {
            resolve(commandList);
            C.off('commandListAvailable', onCommandListAvailable);
        }

        C.on('commandListAvailable', onCommandListAvailable);
    });
}

