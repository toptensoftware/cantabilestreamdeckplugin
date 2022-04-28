function mediaPlayerAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let longHoldTimeout = false;
    let state = "stopped";

    function updateImage()
    {
        let foreColor = settings.foreColor;
        let symbol;
        switch (settings.action)
        {
            case "play":
                symbol = "play";
                foreColor = state == "playing" ? "#00FF00" : settings.foreColor;
                break;

            case "pause":
                symbol = "pause";
                foreColor = state == "paused" ? "#FF5500" : settings.foreColor;
                break;

            case "stop":
                symbol = "stop";
                break;

            case "playPause":
            case "playStop":
                switch (state)
                {
                    case "playing":
                        symbol = "play";
                        foreColor = "#00FF00";
                        break;

                    case "paused":
                        symbol = "pause";
                        foreColor = "#FF5500";
                        break;

                    case "stopped":
                        symbol = "play";
                        break;
                }
                break;

            case "fastForwardSpeed1":
            case "fastForwardSpeed2":
                symbol = "fastForward";
                break;
    
            case "rewindSpeed1":
            case "rewindSpeed2":
                symbol = "rewind";
                break;

            default:
                symbol = settings.action;
                break;
        }

        image.disabled = C.state != "connected";
        image.setSvg(`images/transport_${symbol}.svg`, {
            "#background.fill": settings.backColor,
            "#848484": foreColor,
        });
    }

    // Callback from Cantabile that transport state has changed
    function onStateChanged(value)
    {
        switch (value)
        {
            case 0: 
                state = "stopped";
                break;

            case 1:
                state = "playing";
                break;

            case 2:
                state = "paused";
                break;

        }
        updateImage();
    }

    let watch = null;

    function needsState()
    {
        switch (settings.action)
        {
            case "play":
            case "pause":
            case "stop":
            case "playPause":
            case "playStop":
                return true;
        }
        return false;
    }

    function startWatching()
    {
        stopWatching();

        if (needsState())
        {
            watch = C.bindings.watch("global.indexedMediaPlayer.state", [0, parseInt(settings.mediaPlayerIndex)-1], null, onStateChanged);
        }
        state = "stopped";
    }

    function stopWatching()
    {
        watch?.unwatch();
        watch = null;
        state = "stopped";
    }

    function wantsLongPress()
    {
        switch (settings.action)
        {
            case "playPause":
            case "playStop":
                return true;
        }
        return false;
    }

    function isMomentary()
    {
        switch (settings.action)
        {
            case "fastForwardSpeed1":
            case "fastForwardSpeed2":
            case "rewindSpeed1":
            case "rewindSpeed2":
                return true;
        }
        return false;
    }

    function mapActionToBindingPoint()
    {
        // For some reason the binding point names in Cantabile for these have capital
        // leading letter.  Build 4047 and later makes the lookup of the name case-insensitive
        // but until then we need to fudge it.
        switch (settings.action)
        {
            case "fastForwardSpeed1": return "FastForwardSpeed1";
            case "fastForwardSpeed2": return "FastForwardSpeed2";
            case "rewindSpeed1": return "RewindSpeed1";
            case "rewindSpeed2": return "RewindSpeed2"
        }
        return settings.action;
    }

    function onPress()
    {
        C.bindings.invoke(`global.indexedMediaPlayer.${mapActionToBindingPoint()}`, null, [0, parseInt(settings.mediaPlayerIndex)-1], null);
    }

    function onLongPress()
    {
        switch (settings.action)
        {
            case "playPause":
                C.bindings.invoke(`global.indexedMediaPlayer.stop`, null, [0, parseInt(settings.mediaPlayerIndex)-1], null);
                break;

            case "playStop":
                C.bindings.invoke(`global.indexedMediaPlayer.pause`, null, [0, parseInt(settings.mediaPlayerIndex)-1], null);
                break;
        }
    }

    return {

        onKeyUp: function (jsonEvent)
        {
            if (isMomentary())
            {
                C.bindings.invoke(`global.indexedMediaPlayer.${mapActionToBindingPoint()}`, 0, [0, parseInt(settings.mediaPlayerIndex)-1], null);
            }
            else if (!wantsLongPress() || longHoldTimeout)
            {
                clearTimeout(longHoldTimeout);
                longHoldTimeout = null;
                onPress();
            }
        },
        onKeyDown: function (jsonEvent)
        {
            if (isMomentary())
            {
                C.bindings.invoke(`global.indexedMediaPlayer.${mapActionToBindingPoint()}`, 1, [0, parseInt(settings.mediaPlayerIndex)-1], null);
            }
            else if (wantsLongPress())
            {
                longHoldTimeout = setTimeout(function() {
                    // Long press, toggle auto-record on/off
                    longHoldTimeout = null;
                    onLongPress();
                }, 1000);
            }
        },
        onDidReceiveSettings: function (jsonEvent)
        {
            settings = $SD.api.initDefaultSettings(jsonEvent, {
                action: "play",
                backColor: "#000000",
                foreColor: "#848484",
                mediaPlayerIndex: 1,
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