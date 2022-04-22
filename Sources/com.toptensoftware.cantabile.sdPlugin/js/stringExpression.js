function stringExpressionAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);

    let watch3;

    function onText(value)
    {
        image.disabled = C.state != "connected";
        image.setText(value, settings.backColor, settings.foreColor);
    }


    function watchText()
    {
        unwatchText();
        
        $SD.api.setTitle(json.context, "");

        watch3 = C.variables.watch(settings.expression, onText)
    }

    function unwatchText()
    {
        watch3?.unwatch();
        watch3 = null;
    }

    return {

        onKeyDown: function(jsonEvent)
        {
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = jsonEvent?.payload?.settings || {};

            if (!settings.hasOwnProperty('backColor'))
            {
                settings = {
                    expression: "$(SongTitle)",
                    backColor: "#000000",
                    foreColor: "#848484",
                };
                $SD.api.setSettings(json.context, settings);
            }

            watchText();
        },
        onWillDisappear: function(jsonEvent)
        {   
            unwatchText();
        },
        onConnectionStateChanged: function()
        {
            updateImage();
        }
    }
}