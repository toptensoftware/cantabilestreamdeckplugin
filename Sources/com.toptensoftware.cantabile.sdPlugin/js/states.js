let statePageEvents = new Cantabile.EventEmitter();
let statePageInfo = null;

statePageEvents.setMaxListeners(32);

function setStatePageInfo(pageInfo)
{
    statePageInfo = pageInfo;
    statePageEvents.emit("changed");
}

function statesAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);

    function resolveIndex()
    {
        let ri = parseInt(settings.index);
        if (statePageInfo)
            ri += statePageInfo.page * statePageInfo.pageSize;
        return ri;
    }

    function updateImage()
    {
        if (settings.action == "loadByIndex")
        {
            let resolvedIndex = resolveIndex();

            let value;
            let backColor = settings.backColor;
            let foreColor = settings.foreColor;

            if (C.songStates.items && resolvedIndex >= 0 && resolvedIndex < C.songStates.items.length)
            {
                let s = C.songStates.items[resolvedIndex];
                value = (s.pr + 1) + "\n" + s.name;

                if (settings.showActive && C.songStates?.currentState == s)
                {
                    foreColor = settings.hilightForeColor ?? "#FFFFFF";
                    backColor = settings.hilightBackColor ?? "#0487f3";
                }
                else if (settings.useStateColor)
                {
                    if (C.application.colors && s.color>0 && s.color < C.application.colors.length)
                    {
                        backColor = util.blendColors(backColor + "FF", C.application.colors[s.color].back);
                    }
                }

            }
            else
                value = "-";


            image.setText(value, backColor, foreColor);
        }
        else
        {
            // Work out image name
            let imageName = "state_" + settings.action;
            if (imageName.endsWith("Delayed"))
            {
                imageName = imageName.substring(0, imageName.length - 7);
            }
            else if (settings.action == "nextPage" || settings.action == "prevPage")
            {
                let dir;
                if (settings.horizontalArrows)
                    dir = settings.action == "nextPage" ? "right" : "left";
                else
                    dir = settings.action == "nextPage" ? "down" : "up";
                imageName = `arrow_${dir}`;
            }

            // Set image
            image.setSvg(`action/images/${imageName}.svg`, {   // `
                "#background.fill": settings.backColor,
                "#848484": settings.foreColor ?? "#848484",
            });
        }
    }

    function doAction()
    {
        switch (settings.action)
        {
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
                if (statePageInfo && statePageInfo.page < statePageInfo.pageCount - 1)
                {
                    statePageInfo.page++;
                    setStatePageInfo(statePageInfo);
                }
                break;

            case "prevPage":
                if (statePageInfo && statePageInfo.page > 0)
                {
                    statePageInfo.page--;
                    setStatePageInfo(statePageInfo);
                }
                break;

            case "loadByIndex": 
                C.songStates.loadStateByIndex(resolveIndex(), false);
                break;
        }
    }

    function onSongStatesChanged()
    {
        updateImage();
    }

    function onAppColorsChanged()
    {
        updateImage();
    }

    function updatePageInfo()
    {
        // Create default page info if none
        if (!statePageInfo)
            statePageInfo = 
            { 
                page: 0,
                pageCount: 0,
                pageSize: settings.pageSize,
            };


        // Get total number of items
        let totalItems =  C.songStates.items?.length ?? 0;

        // Calculate the total number of pages
        statePageInfo.pageCount = Math.floor(totalItems / statePageInfo.pageSize);
        if (totalItems % statePageInfo.pageSize)
            statePageInfo.pageCount++;

        // Work out new actual offset
        if (statePageInfo.page >= statePageInfo.pageCount)
            statePageInfo.page = statePageInfo.pageCount - 1;
        if (statePageInfo.page < 0)
            statePageInfo.page = 0;

        setStatePageInfo(statePageInfo);
    }

    let watching = false;
    let isPageController = false;

    function startWatching()
    {
        stopWatching();

        if (settings.action == "nextPage" && statePageInfo == null)
        {
            C.songStates.on('changed', updatePageInfo);
            updatePageInfo();
            isPageController = true;
        }

        if (settings.action == "loadByIndex")
        {
            C.songStates.on('changed', onSongStatesChanged);
            C.songStates.on('currentStateChanged', onSongStatesChanged);
            statePageEvents.on('changed', onSongStatesChanged);
            C.application.on('changed', onAppColorsChanged);
        }

        C.songStates.open();
        watching = true;
    }

    function stopWatching()
    {
        if (isPageController)
        {
            setStatePageInfo(null);
            isPageController = false;
        }

        if (watching)
        {
            C.songStates.off('changed', onSongStatesChanged);
            C.songStates.off('currentStateChanged', onSongStatesChanged);
            statePageEvents.off('changed', onSongStatesChanged);
            C.songStates.close();
            watching = false;
            isPageController = false;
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
        }
    }
}