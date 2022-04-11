// An event emitted used to broadcast paging info
// to all active buttons.
// The emitted event will be `{deviceId}.onPageInfo`
let statePageEvents = new Cantabile.EventEmitter();
let devicePageInfo = new Map();


function statesAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);
    let pageInfo = null;
    let watching = false;
    let isPageController = false;
    let watchExpr;
    let currentStateName;

    /*
    // Work out new default index
    if (settings.action == "loadByIndex")
    {
        let didSetIndex = false;
        for (var aa of activeActions)
        {
            if (aa[1].json.device == json.device)
            {
                let index = aa[1].handler.getIndex?.();
                if (index !== undefined)
                {
                    if (!settings.hasOwnProperty("index") || index == settings.index)
                    {
                        settings.index = parseInt(index) + 1;
                        didSetIndex = true;
                    }
                }
            }
        }
    }
    */

    // Get page info for this device
    pageInfo = devicePageInfo.get(json.device) ?? null;

    // Work out the actual item index by combining our index
    // setting with the current page base
    function resolveIndex()
    {
        let ri = parseInt(settings.index);
        if (pageInfo)
            ri += pageInfo.page * pageInfo.pageSize;
        return ri;
    }

    function updateText(value)
    {
        currentStateName = value;
        updateImage();
    }

    // Update the image
    function updateImage()
    {
        if (settings.action == "loadByIndex")
        {
            let resolvedIndex = resolveIndex();
            let value;
            let backColor = settings.backColor;
            let foreColor = settings.foreColor;

            // Is this a valid state index?
            if (C.songStates.items && resolvedIndex >= 0 && resolvedIndex < C.songStates.items.length)
            {
                // Get the state
                let s = C.songStates.items[resolvedIndex];

                // Work out text to display
                if (settings.showProgramNumber)
                    value = (s.pr + 1) + "\n" + s.name;
                else
                    value = s.name;

                // Work out colors
                if (settings.showActive && C.songStates?.currentState == s)
                {
                    // The active item uses highlight colors
                    foreColor = settings.hilightForeColor ?? "#FFFFFF";
                    backColor = settings.hilightBackColor ?? "#0487f3";
                }
                else if (settings.useStateColor)
                {
                    // Calculate the color based on the color map from Cantabile
                    if (C.application.colors && s.color>0 && s.color < C.application.colors.length)
                    {
                        backColor = util.blendColors(backColor + "FF", C.application.colors[s.color].back);
                    }
                }

            }
            else
                value = "-";

            // Display text
            image.setText(value, backColor, foreColor);
        }
        else if (settings.action == "choose")
        {
            let display;
            let foreColor = settings.foreColor;
            let backColor = settings.backColor;
            if (currentStateName === undefined)
                display = "";
            else if (currentStateName === "\n\n")
                display = "Choose State";
            else
            {
                let parts = currentStateName.split("\n");
                if (parts.length == 3)
                {
                    if (settings.showProgramNumber)
                        display = `${parts[1]}\n${parts[2]}`;
                    else
                        display = parts[2];

                        if (settings.useStateColor)
                    {
                        // Calculate the color based on the color map from Cantabile
                        let color = parseInt(parts[0])
                        if (C.application.colors && color>0 && color < C.application.colors.length)
                        {
                            backColor = util.blendColors(backColor + "FF", C.application.colors[color].back);
                        }
                    }
                }
                else
                {
                    display = "n/a";
                }

            }

            image.setText(display, backColor, foreColor);
        }
        else
        {
            // Work out image name
            let imageName = "state_" + settings.action;
            if (imageName.endsWith("Delayed"))
            {
                // Same image as non-delayed version
                imageName = imageName.substring(0, imageName.length - 7);
            }
            else if (settings.action == "nextPage" || settings.action == "prevPage")
            {
                // Next previous buttons can be horizontal or vertical
                let dir;
                if (settings.horizontalArrows)
                    dir = settings.action == "nextPage" ? "right" : "left";
                else
                    dir = settings.action == "nextPage" ? "down" : "up";
                imageName = `arrow_${dir}`;

            }

            // Disabled button?
            let foreColor = settings.foreColor ?? "#848484";
            if ((settings.action == "nextPage" && pageInfo && pageInfo.page >= pageInfo.pageCount-1) ||
                (settings.action == "prevPage" && pageInfo && pageInfo.page <= 0))
            {
                foreColor = util.blendColors(settings.backColor + "FF", foreColor + "40").substring(0, 7);
            }

            // Set image
            image.setSvg(`action/images/${imageName}.svg`, {   // `
                "#background.fill": settings.backColor,
                "#848484": foreColor,
            });
        }
    }

    // Invoke the button action
    function doAction()
    {
        switch (settings.action)
        {
            case "choose":
                let deviceType = $SD.applicationInfo.devices.find(x=>x.id == json.device)?.type;
                switch (deviceType)
                {
                    case 0:
                        $SD.api.switchToProfile(null, json.device, "Profiles/Cantabile Choose State");
                        break;

                    case 2:
                        $SD.api.switchToProfile(null, json.device, "Profiles/Cantabile Choose State XL");
                        break;
                }
                break;

            case "next": 
                C.songStates.loadNextState(1, false, false);
                break;

            case "prev": 
                C.songStates.loadNextState(-1, false, false);
                break;

            case "nextDelayed": 
                C.songStates.loadNextState(1, true, false);
                break;

            case "prevDelayed": 
                C.songStates.loadNextState(-1, true, false);
                break;

            case "nextPage":
                if (pageInfo && pageInfo.page < pageInfo.pageCount - 1)
                {
                    pageInfo.page++;
                    broadcastPageInfo(pageInfo);
                }
                break;

            case "prevPage":
                if (pageInfo && pageInfo.page > 0)
                {
                    pageInfo.page--;
                    broadcastPageInfo(pageInfo);
                }
                break;

            case "loadByIndex": 
                C.songStates.loadStateByIndex(resolveIndex(), false);
                if (settings.exitProfile)
                {
                    setTimeout(() => {
                        $SD.api.switchToProfile(null, json.device, null);
                    }, 300);
                }
                break;
        }
    }

    // Called when Cantabile reports something about the states change
    function onSongStatesChanged()
    {
        updateImage();
    }

    // Called when the color table from Cantabile is loaded
    function onAppColorsChanged()
    {
        updateImage();
    }

    // Updates the shared page info with the number of pages
    function updatePageInfo()
    {
        // Create default page info if none
        if (!pageInfo)
        {
            pageInfo = 
            { 
                page: 0,
                pageCount: 0,
                pageSize: settings.pageSize,
            };
        }

        // Get total number of items
        let totalItems =  C.songStates.items?.length ?? 0;

        // Calculate the total number of pages
        pageInfo.pageCount = Math.floor(totalItems / pageInfo.pageSize);
        if (totalItems % pageInfo.pageSize)
            pageInfo.pageCount++;

        // Work out new page
        pageInfo.page = Math.floor(C.songStates.currentStateIndex / pageInfo.pageSize);

        // Work out new actual offset
        if (pageInfo.page >= pageInfo.pageCount)
            pageInfo.page = pageInfo.pageCount - 1;
        if (pageInfo.page < 0)
            pageInfo.page = 0;

        // Send it
        broadcastPageInfo(pageInfo);
    }

    // Send's an updated page info to all associated buttons on the
    // same device/view
    function broadcastPageInfo(info)
    {
        devicePageInfo.set(json.device, info);
        statePageEvents.emit(`${json.device}.onPageInfo`, pageInfo);
    }

    // Receives page info from another button on the same device/view
    function onPageInfo(info)
    {
        pageInfo = info;
        updateImage();
    }

    // Start watching
    function startWatching()
    {
        // Kill old watchers
        stopWatching();

        // If this the page controller then create the page info
        // and monitor Cantabile for changes
        if (settings.action == "nextPage")
        {
            C.songStates.on('changed', updatePageInfo);
            updatePageInfo();
            isPageController = true;
        }

        // These actions all participate in paging so hook to receive
        // the page info when broadcast from other buttons
        if (settings.action == 'nextPage' || 
            settings.action == 'prevPage' ||
            settings.action == 'loadByIndex' )
        {
            statePageEvents.on(`${json.device}.onPageInfo`, onPageInfo);
        }

        // If this is a explicit state button, then watch for changes
        // to the states
        if (settings.action == "loadByIndex")
        {
            C.songStates.on('changed', onSongStatesChanged);
            C.songStates.on('currentStateChanged', onSongStatesChanged);
            C.application.on('changed', onAppColorsChanged);
        }

        // The "choose" action displays the current state.  Use an expression
        // watch since it's more lightweight than watching the full state list
        if (settings.action == "choose")
        {
            watchExpr = C.variables.watch("$(StateColor)\n$(StateProgram)\n$(State)", updateText);
        }

        // Open the song states
        C.songStates.open();
        watching = true;
    }

    function stopWatching()
    {
        // Shut down the page controller and null out the page info
        // for the current device
        if (isPageController)
        {
            broadcastPageInfo(null);
            isPageController = false;
        }

        // Remove other watchers
        if (watching)
        {
            C.songStates.off('changed', onSongStatesChanged);
            C.songStates.off('currentStateChanged', onSongStatesChanged);
            statePageEvents.off(`${json.device}.onPageInfo`, onPageInfo);
            C.songStates.close();
            watching = false;
        }

        // Stop watching expression
        if (watchExpr)
        {
            watchExpr.unwatch();
            watchExpr = null;
            currentStateName = undefined;
        }
    }


    return {

        onKeyUp: function(jsonEvent)
        {
        },
        onKeyDown: function(jsonEvent)
        {
            doAction();
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = jsonEvent?.payload?.settings || {};

            // initialize default settings
            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    action: "next",
                    backColor: "#000000",
                    foreColor: "#848484",
                    pageSize: 12,
                    useStateColor: true,
                    hilightBackColor: "#0487f3",
                    hilightForeColor: "#FFFFFF",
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
        onBroadcastSettings: function(jsonEvent)
        {
            // Only interested in broadcasts from this action type
            if (jsonEvent.action != "com.toptensoftware.cantabile.states")
                return;

            // Not interested in broadcasts from self (already received via didReceiveSettings)
            if (jsonEvent.context == json.context)
                return;

            // Quit if different device
            if (jsonEvent.device != json.device)
                return;

            // loadByIndex
            let newSettings = jsonEvent.payload.settings;
            if (settings.action == "loadByIndex" && newSettings.action == "loadByIndex")
            {
                // Copy shared settings
                settings = Object.assign(Object.assign({}, newSettings), { index: settings.index});

                // Store settings
                $SD.api.setSettings(json.context, settings);
                updateImage();
            }

            if (settings.action.endsWith("Page") && newSettings.action.endsWith("Page"))
            {
                settings.horizontalArrows = newSettings.horizontalArrows;
                $SD.api.setSettings(json.context, settings);
                updateImage();
            }
        },
        getIndex: function() 
        { 
            if (settings.action == "loadByIndex")
                return settings.index;
            else
                return -1;
        }
    }
}