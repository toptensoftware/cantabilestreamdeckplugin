function renderText(value, backColor, foreColor, overlay)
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

    if (overlay)
    {
        ctx.rect(0, 0, 144, 144);
        ctx.fillStyle = overlay;
        ctx.fill();
    }

    return canvas.toDataURL();
}

let cache = new util.LRUCache(100);

function renderTextCached(value, backColor, foreColor, overlay)
{
    let key = `${value}//${backColor}//${foreColor}//${overlay}`;

    let e = cache.get(key);
    if (!e)
    {
        e = renderText(value, backColor, foreColor, overlay);
        cache.set(key, e);
    }

    return e;
}
