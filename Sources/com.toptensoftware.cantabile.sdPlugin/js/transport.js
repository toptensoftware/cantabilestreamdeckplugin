function transportAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let isChecked = false;

    if (!settings.action)
    {
        svgUtils.setImage(json.context, `action/images/play.svg`);
    }

    C.transport.on('stateChanged', stateChanged);

    function stateChanged()
    {
        if (isChecked != showChecked())
        {
            updateImage();
        }
    }

    function updateImage()
    {
        isChecked = showChecked();
        image.setSvg(`action/images/transport_${settings.action}${isChecked ? "_hot" : ""}.svg`, {
            "#background.fill": settings.backColor,
            "#848484": settings.foreColor ?? "#848484",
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
        },
        onWillDisappear: function(jsonEvent)
        {   
            C.transport.removeListener('stateChanged', stateChanged)
        }
    }
}