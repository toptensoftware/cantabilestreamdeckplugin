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
        isChecked = showChecked();
        image.disabled = C.state != "connected";
        image.setSvg(`action/images/transport_${settings.action}${isChecked ? "_hot" : ""}.svg`, {
            "#background.fill": settings.backColor,
            "#848484": settings.foreColor ?? "#848484"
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
        if (isChecked != showChecked())
        {
            updateImage();
        }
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
            settings = jsonEvent?.payload?.settings || {};

            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    action: "play",
                    backColor: "#000000",
                    foreColor: "#848484",
                };
                $SD.api.setSettings(json.context, settings);
            }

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