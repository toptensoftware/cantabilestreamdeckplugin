

function transposeAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let watch;
    let currentValue = null;
    let showValueUntil = 0;
    let hideValueUntil = 0;
    let valueTimer = null;
    let interval;

    function updateImage()
    {
        let img = "";
        switch (settings.action)
        {
            case "transposeUp":
                img = "up";
                break;

            case "transposeDown":
                img = "down";
                break;

            case "transposeOctaveUp":
            case "transposeOctaveUpSnapped":
                img = "upOctave";
                break;

            case "transposeOctaveDown":
            case "transposeOctaveDownSnapped":
                img = "downOctave";
                break;

            case "transposeSet":
                let t = util.parseInterval(settings.transpose);
                if (t < 0)
                    img = "set_down";
                else if (t > 0)
                    img = "set_up";
                else 
                    img = "set_zero";
                break;
        }

        // Load image
        image.disabled = C.state != "connected";
        image.setSvg(`action/images/transpose_${img}.svg`, {
            "$(T)": util.formatInterval(util.parseInterval(settings.transpose)),
            "#background.fill": settings.backColor,
            "#848484": settings.foreColor ?? "#848484",
        });
    }

    function onValueChanged(value)
    {
        currentValue = value;

        if (settings.showValue == "change")
            showValueUntil = Date.now() + 1000;

        updateTitle();
    }

    function updateTitle()
    {
        let now = Date.now();

        if (valueTimer)
            clearTimeout(valueTimer);

        // Work out whether to show value or not
        let show;
        switch (settings.showValue)
        {
            case "always":
                show = true;
                break;

            case "never":
                show = false;
                break;

            case "change":
            case "localChange":
                if (now < hideValueUntil)
                {
                    valueTimer = setTimeout(function () {
                         showValueUntil = 0;
                         updateTitle();
                     }, hideValueUntil - now);
                }
                else
                {
                    show = now < showValueUntil;
                    if (show)
                    {
                        valueTimer = setTimeout(updateTitle, showValueUntil - now);
                    }
                }
                break;
        }

        if (show)
            $SD.api.setTitle(json.context, util.formatInterval(currentValue));
        else
            $SD.api.setTitle(json.context, "");
    }

    function stopWatching()
    {
        watch?.unwatch();
        watch = null;
        currentValue = null;
    }

    function startWatching()
    {
        watch = C.bindings.watch("global.songLevels.transpose", null, null, onValueChanged);

        // Disconnect
        stopWatching();
    }


    function doAction()
    {
        hideValueUntil = Date.now() + 550;
        showValueUntil = 0;

        switch (settings.action)
        {
            /*
            case "transposeUp": 
                adjustTranspose(1);
                break;

            case "transposeDown": 
                adjustTranspose(-1);
               break;
            */

            case "transposeUp": 
            case "transposeDown": 
            case "transposeOctaveUp": 
            case "transposeOctaveUpSnapped": 
            case "transposeOctaveDown": 
            case "transposeOctaveDownSnapped": 
                C.bindings.invoke("global.songLevels." + settings.action);
                $SD.broadcast(json.device, json.context, { localTransposeAdjust: true });
                break;

            case "transposeSet":
                currentValue = util.parseInterval(settings.transpose);
                C.bindings.invoke("global.songLevels.transpose", currentValue);
                $SD.broadcast(json.device, json.context, { localTransposeAdjust: true });
                break;

        }
    }

    function shouldRepeat()
    {
        switch (settings.action)
        {
            case "transposeUp": 
            case "transposeDown": 
                return true;
        }
        return false;
    }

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
            updateTitle();
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = jsonEvent?.payload?.settings || {};

            // initialize default settings
            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    action: "transposeUp",
                    backColor: "#000000",
                    foreColor: "#848484",
                };
                $SD.api.setSettings(json.context, settings);
            }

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
        },
        onBroadcast: function(senderContext, payload)
        {
            if (payload.localTransposeAdjust)
            {
                hideValueUntil = 0;
                showValueUntil = Date.now() + 1000;
                updateTitle();
            }
        }

    }
}