
/* global $SD */
$SD.on('connected', jsn => {
    debugLog('Connected Plugin:', jsn);

    // This is a map of handlers for each of the action instances, keyed on the context
    let activeActions = new Map();

    // This is a map of available actions
    let actions = {
        'com.toptensoftware.cantabile.appcontrol': appControlAction,
        'com.toptensoftware.cantabile.metronome': metronomeAction,
        'com.toptensoftware.cantabile.record': recordAction,
        'com.toptensoftware.cantabile.states': statesAction,
        'com.toptensoftware.cantabile.stringexpression': stringExpressionAction,
        'com.toptensoftware.cantabile.shownotes': showNotesAction,
        'com.toptensoftware.cantabile.tempo': tempoAction,
        'com.toptensoftware.cantabile.transport': transportAction,
    };

    // Register event handlers for all action types
    for (let a in actions)
    {
        $SD.on(a + '.willAppear', jsonObj => {

            //console.log("willAppear", jsonObj.context);

            // Check have payload and settings
            if (!jsonObj.payload || !jsonObj.payload.hasOwnProperty('settings')) 
                return;

            // Create handler
            let handler = actions[a](jsonObj);

            // Cache it
            activeActions.set(jsonObj.context,  handler);

            // Pass it the initial settings
            handler.onDidReceiveSettings?.(jsonObj);
        });

        $SD.on(a + '.didReceiveSettings', jsonObj => {
            const settings = jsonObj.payload.settings;
            const handler = activeActions.get(jsonObj.context);
            if(settings && handler)
                handler.onDidReceiveSettings?.(jsonObj);
        });

        $SD.on(a + '.willDisappear', jsonObj => {
            //console.log("willDisappear", jsonObj.context);

            const handler = activeActions.get(jsonObj.context);
            if (handler)
                handler.onWillDisappear?.(jsonObj);
        });

        $SD.on(a + '.keyDown', jsonObj => {
            const handler = activeActions.get(jsonObj.context);
            if (handler)
                handler.onKeyDown?.(jsonObj);
        });

        $SD.on(a + '.keyUp', jsonObj => {
            const handler = activeActions.get(jsonObj.context);
            if (handler)
                handler.onKeyUp?.(jsonObj);
        });

        $SD.on(a + '.sendToPlugin', jsonObj => {
            if (jsonObj.payload?.event == "broadcastSettings")
            {
                for (let kv of activeActions)
                {
                    kv[1].onBroadcastSettings?.(jsonObj);
                }
            }
            else
            {
                const handler = activeActions.get(jsonObj.context);
                if (handler)
                    handler.onSendToPlugin?.(jsonObj);
            }
        });
    }

});