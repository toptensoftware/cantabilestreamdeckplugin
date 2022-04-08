function sdImage(context)
{
    let currentKey;

    return {

        // Set the current image from svg
        setSvg: function(url, params)
        {
            if (params !== undefined)
                url += util.encodeParams(params);

            if (currentKey != url)
            {
                svgUtils.load(url, svg => $SD.api.setImage(context, svg, 0));
                currentKey = url;
            }
        },

        // Set the current image to text 
        setText: function(value, backColor, foreColor)
        {
            let key = `${value}//${backColor}//${foreColor}`;
            if (currentKey != key)
            {
                $SD.api.setImage(context, renderTextCached(value, backColor, foreColor), 0);
                currentKey = key;
            }
        }
    }
}
