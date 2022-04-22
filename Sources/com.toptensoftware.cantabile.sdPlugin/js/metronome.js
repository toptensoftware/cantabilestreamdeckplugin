function metronomeAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let isHot = false;
    let watch = null;

    let imageMap = 
    {
        "tempoInc": "metronome_tempo_inc",
        "tempoDec": "metronome_tempo_dec",
        "tempoSet": "metronome_set_tempo",
        "tempoNextPreset": "metronome_tempo_next",
        "tempoPrevPreset": "metronome_tempo_prev",
        "timesigNextPreset": "metronome_timesig_next",
        "timesigPrevPreset": "metronome_timesig_prev",
        "timesigSet": "metronome_set_timesig",
        "soundsOnOff": "metronome_sounds"
    }

    function parseTimeSig()
    {
        if (!settings.timesig)
            return null;
        var parts = settings.timesig.split('/');
        if (parts.length != 2)
            return null;

        let n = parseInt(parts[0]);
        let d = parseInt(parts[1]);

        if (n < 2 || n > 12)
            return null;
        
        switch (d)
        {
            case 1:
            case 2:
            case 4:
            case 8:
            case 16:
            case 32:
                break;

            default:
                return null;
        }

        return {n, d};
    }

    function updateImage()
    {
        var ts = parseTimeSig();

        image.disabled = C.state != "connected";
        image.setSvg(`action/images/${imageMap[settings.action]}${isHot ? "_hot" : ""}.svg`, {
            "$(T)": settings.tempo,
            "$(n)": ts?.n ?? "?",
            "$(d)": ts?.d ?? "?",
            "#background.fill": settings.backColor,
            "#848484": settings.foreColor ?? "#848484",
        });
    }

    function stopWatching()
    {
        watch?.unwatch();
        watch = null;
    }

    function startWatching()
    {
        // Disconnect
        stopWatching();

        isHot = false

        if (settings.action == "soundsOnOff")
        {
            watch = C.bindings.watch("global.metronome.enableSounds", null, null, value => {
                isHot = value;
                updateImage();
            });
        }
    }


    function doAction()
    {
        switch (settings.action)
        {
            case "tempoInc": 
                C.bindings.invoke("global.metronome.increaseTempo");
                break;

            case "tempoDec": 
                C.bindings.invoke("global.metronome.decreaseTempo");
                break;

            case "tempoSet":
            {
                let t = parseInt(settings.tempo);
                if (t < 5) t = 5;
                if (t > 300) t = 300;
                C.bindings.invoke("global.metronome.tempo", t);
                break;
            }

            case "tempoNextPreset":
                C.bindings.invoke("global.metronome.nextTempoPreset");
                break;

            case "tempoPrevPreset":
                C.bindings.invoke("global.metronome.previousTempoPreset");
                break;

            case "timesigNextPreset":
                C.bindings.invoke("global.metronome.nextTimeSignaturePreset");
                break;

            case "timesigPrevPreset":
                C.bindings.invoke("global.metronome.previousTimeSignaturePreset");
                break;

            case "timesigSet":
                let ts = parseTimeSig();
                if (ts)
                {
                    C.bindings.invoke("global.metronome.timeSignatureNumerator", ts.n);
                    C.bindings.invoke("global.metronome.timeSignatureDenominator", ts.d);
                }
                break;

                case "soundsOnOff":
                C.bindings.invoke("global.metronome.enableSounds", isHot ? 0 : 1);
                break;
        }
    }

    function shouldRepeat()
    {
        switch (settings.action)
        {
            case "tempoInc": 
            case "tempoDec": 
                return true;
        }
        return false;
    }

    let interval;

    return {

        onKeyUp: function(jsonEvent)
        {
            if (interval)
            {
                clearInterval(interval);
                interval = null;
            }
        },
        onKeyDown: function(jsonEvent)
        {
            doAction();

            if (shouldRepeat())
            {
                interval = setInterval(function ()
                {
                    doAction();
                    if (interval)
                    {
                        clearInterval(interval);
                        interval = setInterval(doAction, 30);
                    }
                }, 500);
            }
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = jsonEvent?.payload?.settings || {};

            // initialize default settings
            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    action: "tempoInc",
                    tempo: 120,
                    timesig: "4/4",
                    backColor: "#000000",
                    foreColor: "#848484",
                };
                $SD.api.setSettings(json.context, settings);
            }

            if (parseInt(settings.tempo) < 5)
                settings.tempo = 5;
            if (parseInt(settings.tempo) > 300)
                settings.tempo = 300;
            
            startWatching();
            updateImage();
        },
        onWillDisappear: function(jsonEvent)
        {   
            stopWatching();
        },
        onConnectionStateChanged: function()
        {
            updateImage();
        }
    }
}