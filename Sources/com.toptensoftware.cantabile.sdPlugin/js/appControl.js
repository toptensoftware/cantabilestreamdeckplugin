function appControlAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let watch;
    let isHot = false;


    function updateImage()
    {
        image.setSvg(`action/images/appcontrol_${settings.action}${isHot ? "_hot" : ""}.svg`, {
            "#background.fill": settings.backColor,
            "#848484": settings.foreColor ?? "#848484",
        });
    }

    function stopWatching()
    {
        watch?.unwatch();
        watch = null;
    }

    function updateWatchLiveMode()
    {
        // Disconnect
        stopWatching();

        isHot = false;

        // Connect
        if (settings.action == "liveMode")
        {
            let watch = C.bindings.watch("global.view.liveMode", null, null, value => {

                isHot = value;
                updateImage();

            });
        }
    }

    return {

        onKeyUp: function(jsonEvent)
        {
            switch (settings.action)
            {
                case "liveMode": 
                    C.bindings.invoke("global.view.liveMode", isHot ? 0 : 1);
                    break;

                case "allSoundsOff": 
                    C.bindings.invoke("global.engine.allSoundsOff");
                    break;

                case "continue":
                    C.bindings.invoke("global.setList.nextSongPartInstant");
                    break;

                case "goBack":
                    $SD.api.switchToProfile(json.context, json.device, null);
                    break;
            }
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = jsonEvent?.payload?.settings || {};

            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    action: "liveMode",
                    backColor: "#000000",
                    foreColor: "#848484",
                };
                $SD.api.setSettings(json.context, settings);
            }

            updateWatchLiveMode();
            updateImage();
        },
        onWillDisappear: function(jsonEvent)
        {   
            stopWatching();
        }
    }
}