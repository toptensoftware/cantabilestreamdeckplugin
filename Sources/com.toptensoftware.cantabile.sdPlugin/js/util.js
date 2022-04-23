var util = {};

(function(){

    let LRUCache = function (capacity) {
        this.capacity = capacity;
        this.map = new Map(); // this stores the entire array
      
        // this is boundaries for double linked list
        this.head = {};
        this.tail = {};
      
        this.head.next = this.tail; // initialize your double linked list
        this.tail.prev = this.head;
      };

     LRUCache.prototype.get = function (key) {
        if (this.map.has(key)) {
          // remove elem from current position
          let c = this.map.get(key);
          c.prev.next = c.next;
          c.next.prev = c.prev;
      
          this.tail.prev.next = c; // insert it after last element. Element before tail
          c.prev = this.tail.prev; // update c.prev and next pointer
          c.next = this.tail;
          this.tail.prev = c; // update last element as tail
      
          return c.value;
        } else {
          return null; // element does not exist
        }
      };

      LRUCache.prototype.set = function (key, value) {
        if (this.get(key) !== null) {
          // if key does not exist, update last element value
          this.tail.prev.value = value;
        } else {
          // check if map size is at capacity
          if (this.map.size === this.capacity) {
            //delete item both from map and DLL
            this.map.delete(this.head.next.key); // delete first element of list
            this.head.next = this.head.next.next; // update first element as next element
            this.head.next.prev = this.head;
          }
      
          let newNode = {
            value,
            key,
          }; // each node is a hashtable that stores key and value
      
          // when adding a new node, we need to update both map and DLL
          this.map.set(key, newNode); // add current node to map
          this.tail.prev.next = newNode; // add node to end of the list
          newNode.prev = this.tail.prev; // update prev and next pointers of newNode
          newNode.next = this.tail;
          this.tail.prev = newNode; // update last element
        }
      };

    util.LRUCache = LRUCache;

    util.encodeParams = function(obj)
    {
        return Object.keys(obj).map(e => `${encodeURIComponent(e)}=${encodeURIComponent(obj[e])}`).join("&");
    }

    function getHexComponent(hex, pos)
    {
        return hex.substr(1 + pos * 2, 2);
    }

    function hexToRGBA(hex)
    {
        return {
          R: parseInt(getHexComponent(hex, 0), 16),
          G: parseInt(getHexComponent(hex, 1), 16),
          B: parseInt(getHexComponent(hex, 2), 16),
          A: parseInt(getHexComponent(hex, 3), 16),
        }
    }

    function formatHexComponent(val)
    {
        val = Math.round(val);
        if (val < 0) return "00";
        if (val > 255) return "FF";
        return val.toString(16).padStart(2, 0)
    }

    function RGBAToHex(rgba)
    {
        return `#${formatHexComponent(rgba.R)}${formatHexComponent(rgba.G)}${formatHexComponent(rgba.B)}${formatHexComponent(rgba.A)}`
    }

    util.blendColors = function(back, fore)
    {
      let fore_rgba = hexToRGBA(fore);
      let back_rgba = hexToRGBA(back);

      if (fore_rgba.A == 255)
        return fore;

      let Aa = fore_rgba.A / 255;
      let Ba = back_rgba.A / 255;
      let OneMinusAa = 1.0 - Aa;

      let blended = {
        R: (fore_rgba.R * Aa / 255 + back_rgba.R * Ba * OneMinusAa / 255) * 255,
        G: (fore_rgba.G * Aa / 255 + back_rgba.G * Ba * OneMinusAa / 255) * 255,
        B: (fore_rgba.B * Aa / 255 + back_rgba.B * Ba * OneMinusAa / 255) * 255,
        A: (Aa + Ba * OneMinusAa) * 255,
      };

      return RGBAToHex(blended);
    }

    util.db2s = function(db)
    {
        if (db < -60)
            return 0;
        return Math.pow(10.0, db / 20.0);
    }
    util.s2db = function(s)
    {
        return 20 * Math.log10(s);
    }

    util.parseDbStops = function(str)
    {
      if (!str)
        return;
      // Parse the split points into a sorted array of scalar values
      let stops = str.split(' ')
                      .filter(x=>!!x)
                      .map(x=> x.toLowerCase() == "-inf" ? 0 : util.db2s(Number(x)));
      stops.sort();
      return stops;
    }

    // Find next stop point
    util.findNextStop = function(stops, from, dir)
    {
        for (let i=0; i<stops.length; i++)
        {
            let val = stops[dir < 0 ? stops.length - 1 - i : i];
            let delta = (val - from);

            // Don't get stuck on same value due to float rounding in Cantabile
            if (Math.abs(delta) < 0.00001)
              delta = 0;
              
            if (delta * dir > 0)
                return val;
        }

        return stops[dir < 0 ? 0 : stops.length - 1];
    }

    // Format a scalar gain value in db
    util.formatDb = function(val)
    {
        if (val == 0)
          return "-∞";
        return util.s2db(val).toFixed(1) + " dB";
    }

    util.formatInterval = function(interval)
    {
      if (!interval)
        return "0";

      let direction = interval < 0 ? -1 : 1;
      interval = Math.abs(interval);

      let octaves = Math.floor(interval / 12);
      let semis = interval % 12;

      return `${direction < 0 ? "-" : "+"}${octaves}.${semis}`;
    }

    util.parseInterval = function(str)
    {
      if (!str)
        return 0;

      let parts = str.split('.');
      if (parts.length < 1 || parts.length > 2)
        return 0;

      let octaves = parseInt(parts[0]) || 0;
      let semis = parseInt(parts.length == 2 ? parts[1] : 0) || 0;

      let sign = octaves < 0 ? -1 : 1;
      octaves = Math.abs(octaves);

      let interval = (octaves * 12 + semis) * sign;
      if (interval < -127 || interval > 127)
          return 0;

      return interval;
    }

    util.formatSeconds = function(seconds)
    {
      if (seconds >= 3600)
          return `${Math.floor(seconds / 3600)}:${(Math.floor(seconds / 60) % 60).toString().padStart(2, 0)}:${(seconds%60).toString().padStart(2, 0)}`;
      else
        return `${Math.floor(seconds/60).toString().padStart(2, 0)}:${(seconds%60).toString().padStart(2, 0)}`;
    }

    util.parseSeconds = function(str)
    {
      if (str.endsWith("h"))
      {
        return Number(str.substring(0, str.length - 1)) * 60 * 60;
      }

      if (str.endsWith("m"))
      {
        return Number(str.substring(0, str.length - 1)) * 60;
      }

      if (str.endsWith("s"))
      {
        return Number(str.substring(0, str.length - 1));
      }

      var parts = str.split(':');
      if (parts.length == 1)
        return parseInt(parts[0]);

      if (parts.length == 2)
        return parseInt(parts[0]) * 60 + parseInt(parts[1]);

      if (parts.length == 3)
        return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);

      return 0;
    }

    util.parseSecondsList = function(str)
    {
      if (!str)
        return [];
      // Parse the split points into a sorted array of scalar values
      return str.split(' ')
                      .filter(x=>!!x)
                      .map(x=> util.parseSeconds(x));
    }

    util.parseBankedProgramNumber = function(str)
    {
      let parts = str.split('.');
      let n = 0;
      for (let i=0; i<parts.length; i++)
      {
        let p = parseInt(parts[i]);
        n = n * 128 + p;
      }
      return n;
    }


})();
