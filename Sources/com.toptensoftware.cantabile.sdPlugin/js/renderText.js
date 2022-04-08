function renderText(value, backColor, foreColor)
{
    let canvas = document.createElement('canvas');
    canvas.width = 144;
    canvas.height = 144;

    let ctx = canvas.getContext('2d');

    ctx.rect(0, 0, 144, 144);
    ctx.fillStyle = backColor;
    ctx.fill();

    ctx.font = "24pt Arial";
    ctx.fillStyle = foreColor;
    ctx.drawWrappedText(value, 0, 0, 144, 144, "center", "center");

    return canvas.toDataURL();
}

let cache = new util.LRUCache(100);

function renderTextCached(value, backColor, foreColor)
{
    let key = `${value}//${backColor}//${foreColor}`;

    let e = cache.get(key);
    if (!e)
    {
        e = renderText(value, backColor, foreColor);
        cache.set(key, e);
    }

    return e;
}
