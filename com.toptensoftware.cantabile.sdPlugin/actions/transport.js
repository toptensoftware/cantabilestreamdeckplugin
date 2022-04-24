function transportAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);

    function updateImage()
    {
        let foreColor = settings.foreColor;
        if (isActive())
        {
            foreColor = settings.action == "play" ? "#00FF00" : "#FF5500";
        }

        image.disabled = C.state != "connected";
        image.setSvg(`images/transport_${settings.action}.svg`, {
            "#background.fill": settings.backColor,
            "#848484": foreColor,
        });
    }

    // Should the button be shown in active state?
    function isActive()
    {
        switch (settings.action)
        {
            case "play": return C.transport.state == "playing";
            case "pause": return C.transport.state == "paused";
                deafult: return false;
        }
    }

    // Callback from Cantabile that transport state has changed
    function onStateChanged()
    {
        updateImage();
    }

    function startWatching()
    {
        stopWatching();

        C.transport.on('stateChanged', onStateChanged);
    }

    function stopWatching()
    {
        C.transport.off('stateChanged', onStateChanged);
    }

    return {

        onKeyUp: function (jsonEvent)
        {
            switch (settings.action)
            {
                case "play": C.transport.play(); break;
                case "pause": C.transport.pause(); break;
                case "stop": C.transport.stop(); break;
            }
        },
        onDidReceiveSettings: function (jsonEvent)
        {
            settings = $SD.api.initDefaultSettings(jsonEvent, {
                action: "play",
                backColor: "#000000",
                foreColor: "#848484",
            });

            updateImage();
            startWatching();
        },
        onWillDisappear: function (jsonEvent)
        {
            C.transport.removeListener('stateChanged', onStateChanged)
            stopWatching();
        },
        onConnectionStateChanged: function ()
        {
            updateImage();
        }
    }
}