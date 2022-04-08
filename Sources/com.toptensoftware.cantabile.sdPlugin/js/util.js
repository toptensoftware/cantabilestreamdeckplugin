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
        return "?".concat(Object.keys(obj).map(e => `${encodeURIComponent(e)}=${encodeURIComponent(obj[e])}`).join("&"))
    }

})();
