function sdImage(context)
{
    let currentKey;

    return {

        // Set the current image from svg
        setSvg: function(url, params)
        {
            if (this.disabled)
            {
                if (!params) params = {};
                params["</svg>"] = '<rect style="fill:#000000;opacity:.90" x="0" y="0" width="20" height="20" /></svg>';
            }

            if (params !== undefined)
            {
                url += url.indexOf('?') >= 0 ? '&' : '?'
                url += util.encodeParams(params);
            }

            if (currentKey != url)
            {
                svgUtils.load(url, svg => $SD.api.setImage(context, svg, 0));
                currentKey = url;
            }
        },

        // Set the current image to text 
        setText: function(value, backColor, foreColor)
        {
            let key = `${value}//${backColor}//${foreColor}//${this.disabled}`;
            if (currentKey != key)
            {
                $SD.api.setImage(context, renderTextCached(value, backColor, foreColor, this.disabled ? "#000000E5" : null), 0);
                currentKey = key;
            }
        }
    }
}
