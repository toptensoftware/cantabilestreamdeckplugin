function recordAction(json)
{
    let settings = json.payload.settings;
    let image = new sdImage(json.context);

    let watch1 = C.bindings.watch("global.recorder.toggleRecording", null, null, onRecordingChanged);
    let watch2 = C.bindings.watch("global.recorder.toggleAutoRecord", null, null, onAutoRecordChanged);

    let isRecording = false;
    let isAutoRecord = false;
    let longHoldTimeout = false;

    function onRecordingChanged(value)
    {
        isRecording = value;
        updateImage();
    }

    function onAutoRecordChanged(value)
    {
        isAutoRecord = value;
        updateImage();
    }

    function updateImage()
    {
        image.disabled = C.state != "connected";
        image.setSvg(`action/images/record.svg`, {
            "#background.fill": settings.backColor,
            "#848484": isRecording ? "#FF0000" : settings.foreColor,
            "#autoRing.display": isAutoRecord ? "show" : "none",
        });
    }

    return {

        onKeyUp: function(jsonEvent)
        {
            if (longHoldTimeout)
            {
                clearTimeout(longHoldTimeout);
                C.bindings.invoke("global.recorder.toggleRecording", isRecording ? 0 : 1);
            }
        },
        onKeyDown: function(jsonEvent)
        {
            longHoldTimeout = setTimeout(function() {
                longHoldTimeout = null;
                C.bindings.invoke("global.recorder.toggleAutoRecord", isAutoRecord ? 0 : 1);
            }, 1000);
        },
        onDidReceiveSettings: function(jsonEvent)
        {
            settings = $SD.api.initDefaultSettings(jsonEvent, {
                backColor: "#000000",
                foreColor: "#848484",
            });

            updateImage();
        },
        onWillDisappear: function(jsonEvent)
        {   
            watch1.unwatch();
            watch2.unwatch();
        },
        onConnectionStateChanged: function()
        {
            updateImage();
        }

    }
}