(function (factory) {
  // Packaging/modules magic dance
  var L;
  if (typeof define === 'function' && define.amd) {
    // AMD
    define(['leaflet'], factory);
  } else if (typeof module !== 'undefined') {
    // Node/CommonJS
    L = require('leaflet');
    module.exports = factory(L);
  } else {
    // Browser globals
    if (typeof window.L === 'undefined') {
      throw new Error('Leaflet must be loaded first');
        }
    factory(window.L);
  }
}(function (L) {
  'use strict';

  L.Control.Zoominfo = (function () {

    var Zoominfo = L.Control.extend({
      options: {
        position: 'topleft',
        styleNS: 'leaflet-control-zoominfo',
        display: 'info'
      },

      onAdd: function (map) {
        this._map = map;
        this._ui = this._createUI();

        map.whenReady(this._initInfo,        this)
          .whenReady(this._initEvents,      this)
          .whenReady(this._updateInfoValue, this)
          .whenReady(this._updateDisabled,  this);
        return this._ui.bar;
      },

      onRemove: function (map) {
        map.off('zoomlevelschange',         this._updateSize,      this)
          .off('zoomend zoomlevelschange', this._updateInfoValue, this)
          .off('zoomend zoomlevelschange', this._updateDisabled,  this);
      },

      _createUI: function () {
        var ui = {},
          ns = this.options.styleNS;

        ui.bar     = L.DomUtil.create('div', ns + ' leaflet-bar');
        ui.zoomIn  = this._createZoomBtn('in', 'top', ui.bar);
        ui.wrap    = L.DomUtil.create('div', ns + '-wrap leaflet-bar-part', ui.bar);
        ui.zoomOut = this._createZoomBtn('out', 'bottom', ui.bar);
        ui.body    = L.DomUtil.create('div', ns + '-body', ui.wrap);
        if (this.options.display === 'dropdown') {
          ui.info    = L.DomUtil.create('div', ns + '-info ' + ns + '-dropdown');
          ui.selector = L.DomUtil.create('select', ns + '-dropdown', ui.info);
        } else if (this.options.display === 'radios') {
          ui.info    = L.DomUtil.create('div', ns + '-info ' + ns + '-radios');
          ui.selector = L.DomUtil.create('div', ns + '-radios-body', ui.info);
        } else {
          ui.info    = L.DomUtil.create('div', ns + '-info');
        }

        L.DomEvent.disableClickPropagation(ui.bar);
        L.DomEvent.disableClickPropagation(ui.info);

        return ui;
      },
      _createZoomBtn: function (zoomDir, end, container) {
        var classDef = this.options.styleNS + '-' + zoomDir +
            ' leaflet-bar-part' +
            ' leaflet-bar-part-' + end,
          link = L.DomUtil.create('a', classDef, container);

        link.href = '#';
        link.title = 'Zoom ' + zoomDir;

        L.DomEvent.on(link, 'click', L.DomEvent.preventDefault);

        return link;
      },

      _initInfo: function () {
        if (this.options.display === 'dropdown' || this.options.display === 'radios') {
          this._ui.bar.appendChild(this._ui.info);
        } else {
          this._ui.body.appendChild(this._ui.info);
        }
      },
      _initEvents: function () {
        this._map
          .on('zoomend zoomlevelschange', this._updateInfoValue, this)
          .on('zoomend zoomlevelschange', this._updateDisabled,  this);

        L.DomEvent.on(this._ui.zoomIn,  'click', this._zoomIn,        this);
        L.DomEvent.on(this._ui.zoomOut, 'click', this._zoomOut,       this);
        if (this._ui.selector) {
          L.DomEvent.on(this._ui.selector, 'change', this._zoomTo, this);
        }
      },

      _zoomIn: function (e) {
        this._map.zoomIn(e.shiftKey ? 3 : 1);
      },
      _zoomOut: function (e) {
        this._map.zoomOut(e.shiftKey ? 3 : 1);
      },

      _zoomTo: function (e) {
        var value = parseInt(e.target.value, 10);
        if (!isNaN(value)) {
          this._map.setZoom(value);
        }
      },

      _zoomLevels: function () {
        var zoomLevels = this._map.getMaxZoom() - this._map.getMinZoom() + 1;
        return zoomLevels < Infinity ? zoomLevels : 0;
      },
      _toZoomLevel: function (value) {
        return value + this._map.getMinZoom();
      },
      _toValue: function (zoomLevel) {
        return zoomLevel - this._map.getMinZoom();
      },

      _updateInfoValue: function () {
        var zoom = this._map.getZoom();

        if (this.options.display === 'dropdown') {
          this._updateZoomSelector();
          if (this._ui.selector) {
            this._ui.selector.value = String(zoom);
          }
        } else if (this.options.display === 'radios') {
          this._updateZoomSelector();
          this._updateRadios(zoom);
        } else if (this._ui.info) {
          this._ui.info.innerHTML = '<strong>' + zoom + '</strong>';
        }
      },
      _updateZoomSelector: function () {
        var minZoom = this._map.getMinZoom(),
          maxZoom = this._map.getMaxZoom(),
          i;

        if (!isFinite(minZoom) || !isFinite(maxZoom)) {
          return;
        }

        if (this.options.display === 'dropdown' && this._ui.selector) {
          var select = this._ui.selector;

          if (select.options.length === maxZoom - minZoom + 1 &&
              select.options[0].value === String(minZoom) &&
              select.options[select.options.length - 1].value === String(maxZoom)) {
            return;
          }

          select.innerHTML = '';
          for (i = minZoom; i <= maxZoom; i += 1) {
            var option = L.DomUtil.create('option', '', select);
            option.value = String(i);
            option.textContent = String(i);
          }
        } else if (this.options.display === 'radios' && this._ui.selector) {
          var container = this._ui.selector;
          var radios = container.querySelectorAll('input[type="radio"]');

          if (radios.length === maxZoom - minZoom + 1 &&
              radios[0].value === String(minZoom) &&
              radios[radios.length - 1].value === String(maxZoom)) {
            return;
          }

          container.innerHTML = '';
          for (i = minZoom; i <= maxZoom; i += 1) {
            var input = L.DomUtil.create('input', '', container);
            input.type = 'radio';
            input.name = this.options.styleNS + '-zoom';
            input.value = String(i);
            var label = L.DomUtil.create('label', '', container);
            label.textContent = String(i);
            label.appendChild(input);
          }
        }
      },
      _updateRadios: function (zoom) {
        var radios = this._ui.selector ? this._ui.selector.querySelectorAll('input[type="radio"]') : [],
          i;

        for (i = 0; i < radios.length; i += 1) {
          radios[i].checked = (String(radios[i].value) === String(zoom));
        }
      },
      _updateDisabled: function () {
        var zoomLevel = this._map.getZoom(),
          className = this.options.styleNS + '-disabled';

        L.DomUtil.removeClass(this._ui.zoomIn,  className);
        L.DomUtil.removeClass(this._ui.zoomOut, className);

        if (zoomLevel === this._map.getMinZoom()) {
          L.DomUtil.addClass(this._ui.zoomOut, className);
        }
        if (zoomLevel === this._map.getMaxZoom()) {
          L.DomUtil.addClass(this._ui.zoomIn, className);
        }
      }
    });

    return Zoominfo;
  })();

  L.Map.addInitHook(function () {
    if (this.options.zoominfoControl) {
      this.zoominfoControl = new L.Control.Zoominfo(this.options.zoominfoOptions);
      this.addControl(this.zoominfoControl);
    }
  });

  L.control.zoominfo = function (options) {
    return new L.Control.Zoominfo(options);
  };
}));
