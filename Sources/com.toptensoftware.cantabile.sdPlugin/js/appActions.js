function appActionsAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let watch;
    let isHot = false;


    function updateImage()
    {
        image.setSvg(`action/images/appactions_${settings.action}${isHot ? "_hot" : ""}.svg`, {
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

        onKeyUp: async function(jsonEvent)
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
                    $SD.api.switchToProfile(null, json.device, null);
                    break;

                case "uiCommand":
                    C.commands.invoke(settings.command);
                    break;

                case "bindingPoint":
                    // Get the binding point
                    let bps = await GetBindingPoints('target');
                    let bp = bps.find(x => x.name == settings.bindingPoint);

                    // Work out params, value etc...
                    let indicies = null;
                    let value = null;
                    let param = null;
                    if (bp.indicies?.length)
                        indicies = JSON5.parse('[' + settings.bindingPointIndicies + ']');
                    if (bp.kind != 'command' && settings.bindingPointValue != "")
                        value = JSON5.parse(settings.bindingPointValue);
                    if (bp.parameterKind != 'none' && settings.bindingPointParameter != "")
                        param = JSON5.parse(settings.bindingPointParameter);

                    // Invoke it
                    C.bindings.invoke(settings.bindingPoint, value, indicies, param);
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
        },
        onPropertyInspectorDidAppear: async function(jsonEvent)
        {
            let cl = await GetCommandList();
            let bp = await GetBindingPoints("target");
            $SD.api.sendToPropertyInspector(json.context, { commandList: cl, bindingPoints: bp }, json.action);
        },
   }
}