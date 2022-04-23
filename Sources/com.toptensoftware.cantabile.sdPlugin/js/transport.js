function transportAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let isChecked = false;

    if (!settings.action)
    {
        svgUtils.setImage(json.context, `action/images/play.svg`);
    }

    function updateImage()
    {
        let foreColor = settings.foreColor;
        if (showChecked())
        {
            foreColor = settings.action == "play" ? "#00FF00" : "#FF5500";
        }

        image.disabled = C.state != "connected";
        image.setSvg(`action/images/transport_${settings.action}.svg`, {
            "#background.fill": settings.backColor,
            "#848484": foreColor,
        });
    }

    function showChecked()
    {
        switch (settings.action)
        {
            case "play": return C.transport.state == "playing";
            case "pause": return C.transport.state == "paused";
            deafult: return false;
        }
    }

    function stateChanged()
    {
        updateImage();
    }


    let watching = false;

    function startWatching()
    {
        stopWatching();

        C.transport.on('stateChanged', stateChanged);
        watching = true;

    }

    function stopWatching()
    {
        if (watching)
        {
            C.transport.off('stateChanged', stateChanged);
            watching = false;
        }
    }

    return {

        onKeyUp: function(jsonEvent)
        {
            switch (settings.action)
            {
                case "play": C.transport.play(); break;
                case "pause": C.transport.pause(); break;
                case "stop": C.transport.stop(); break;
            }
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = $SD.api.initDefaultSettings(jsonEvent, {
                action: "play",
                backColor: "#000000",
                foreColor: "#848484",
            });

            updateImage();
            startWatching();
        },
        onWillDisappear: function(jsonEvent)
        {   
            C.transport.removeListener('stateChanged', stateChanged)
            stopWatching();
        },
        onConnectionStateChanged: function()
        {
            updateImage();
        }
    }
}