let currentSettings = {};
let connectedObj;

$SD.on('connected', (jsonObj) => {

    connectedObj = jsonObj;

    $SD.api.getSettings();

    // Find all fields with 'data-setting' attribute and connect event listeners
    // that forward the value to the plugin
    for (var f of document.querySelectorAll('[data-setting]'))
    {
        // get the setting name
        let setting = f.getAttribute('data-setting');
        let broadcast = f.getAttribute('data-broadcast') !== null;

        // Hook up listener
        switch (f.tagName)
        {
            case 'SELECT':
                f.addEventListener('change', (event) => sendValueToPlugin(event.target.value, setting, broadcast));
                break;

            case 'INPUT':
                if (f.type == 'checkbox')
                    f.addEventListener('change', (event) => sendValueToPlugin(event.target.checked, setting, broadcast));
                else
                    f.addEventListener('input', (event) => sendValueToPlugin(event.target.value, setting, broadcast));
                break;
        }
    }

    // Once everything is connected and setup, show the inspector
    const el = document.querySelector('.sdpi-wrapper');
    el.classList.remove('hidden');
});

// Callback to receive settings from the plugin. Update fields to reflect settings
$SD.on('didReceiveSettings', (jsonObj) => {

    // Store new current settings
    currentSettings = jsonObj?.payload?.settings ?? {};

    // Call optional handler to configure fields before trying to set their values
    willLoadSettings?.();

    // Find all fields with 'data-setting' attribute and set the value from the
    // settings object
    for (var f of document.querySelectorAll('[data-setting]'))
    {
        // get the setting name
        let setting = f.getAttribute('data-setting');

        // If we have that setting then apply it to the field
        if (currentSettings.hasOwnProperty(setting))
        {
            if (f.type == 'checkbox')
                f.checked = currentSettings[setting];
            else
                f.value = currentSettings[setting];
        }
    }

    showFields();
});

// Handler for change notifications from fields forwards values to the plugin
// and hides/shows dependent fields
function sendValueToPlugin(value, param, broadcast) {

    // Store new value
    currentSettings[param] = value;

    // Send it
    if($SD && $SD.connection) 
    {
        $SD.api.setSettings(null, currentSettings);
        if (broadcast)
        {
            $SD.api.sendToPlugin(connectedObj.uuid, connectedObj.actionInfo.action, {
                event: "broadcastSettings",
                settings: currentSettings,
            });
        }
    }

    // Show/Hide Fields
    showFields();
}

// Show/Hide fields according to 'data-show' attribute
function showFields()
{
    configureFields?.();
    for (var f of document.querySelectorAll('[data-show]'))
    {
        let condition = eval(f.getAttribute('data-show'));
        if (condition)
        {
            f.classList.remove('sdpi-hidden');
        }
        else
        {
            f.classList.add('sdpi-hidden');
        }
    }
}