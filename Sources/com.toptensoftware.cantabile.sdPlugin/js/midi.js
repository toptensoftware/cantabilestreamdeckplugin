function midiAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);


    function updateImage()
    {
        image.disabled = C.state != "connected";
        let foreColor = settings.foreColor;
        let backColor = settings.backColor;
        if (isPressed && settings.interaction == "toggleButton")
        {
            foreColor = settings.activeForeColor;
            backColor = settings.activeBackColor;
        }
        image.setText(isPressed ? settings.activeTitle : settings.title, backColor, foreColor);
    }

    function makePayload(value)
    {
        if (maxControllerValue() == 0)
            value = 0;

        let controller;
        if (settings.controllerKind == "BankedProgramChange")
            controller = util.parseBankedProgramNumber(settings.controller);
        else
            controller = parseInt(settings.controller)

        return {
            channel: parseInt(settings.channel) - 1,
            kind: settings.controllerKind,
            controller: controller,
            value: value,
        };
    }

    function maxControllerValue()
    {
        switch (settings.controllerKind)
        {
            case "Note":
            case "Controller":
            case "ChannelPressure":
            case "RpnCoarse":
            case "NRpnCoarse":
                return 127;

            case "RpnFine":
            case "NRpnFine":
            case "FineController":
            case "PitchBend":
            case "MasterVolume":
            case "MasterBalance":
                return 16383;
        }
        return 0;
    }

    let isPressed = false;

    function sendMidi(payload)
    {
        if (settings.target)
            C.bindings.invoke(settings.target, payload);
    }

    function sendPressedState(pressed)
    {
        if (pressed)
            sendMidi(makePayload(settings.pressedValue == "" ? maxControllerValue() : parseInt(settings.pressedValue)));
        else
        {
            // Only send the off value when there is an actual controller value
            if (maxControllerValue() != 0)
               sendMidi(makePayload(settings.releasedValue == "" ? 0 : parseInt(settings.releasedValue)));
        }
    }

    return {

        onKeyUp: function(jsonEvent)
        {
            switch (settings.interaction)
            {
                case "momentaryButton":
                    sendPressedState(false);
                    break;

                case "toggleButton":
                    isPressed = !isPressed;
                    sendPressedState(isPressed);
                    updateImage();
                    break;
            }
        },
        onKeyDown: function(jsonEvent)
        {
            switch (settings.interaction)
            {
                case "button":
                case "momentaryButton":
                    sendPressedState(true);
                    break;
            }
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = jsonEvent?.payload?.settings || {};

            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    backColor: "#000000",
                    foreColor: "#848484",
                };
                $SD.api.setSettings(json.context, settings);
            }

            updateImage();
        },
        onPropertyInspectorDidAppear: async function(jsonEvent)
        {
            let pl = await GetMidiPortList();
            $SD.api.sendToPropertyInspector(json.context, { portList: pl }, json.action);
        },
       onWillDisappear: function(jsonEvent)
        {   
        },
        onConnectionStateChanged: function()
        {
            updateImage();
        }
    }
}