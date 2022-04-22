function midiAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);


    function updateImage()
    {
        image.disabled = C.state != "connected";
        image.setText("MIDI", settings.backColor, settings.foreColor);
    }

    return {

        onKeyUp: function(jsonEvent)
        {
        },
        onKeyDown: function(jsonEvent)
        {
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
        onWillDisappear: function(jsonEvent)
        {   
        },
        onConnectionStateChanged: function()
        {
            updateImage();
        }
    }
}