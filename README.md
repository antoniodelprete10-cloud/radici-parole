# Le radici delle nostre parole – dataviz Radar QN

Pagina indice con anteprime e snippet: https://antoniodelprete10-cloud.github.io/radici-parole/

| Dataviz | URL | Dati |
|---|---|---|
| Grafico 1 – L’Italia dei dialetti (interattivo) | https://antoniodelprete10-cloud.github.io/radici-parole/italia-dei-dialetti/ | italia-dei-dialetti/data/ |
| Grafico 2 – Le radici delle nostre parole | https://antoniodelprete10-cloud.github.io/radici-parole/ondate/ | data/albero.csv, data/ondate.csv, data/influssi.csv, data/parole.csv |
| Grafico 3 – Il tramonto dei dialetti | https://antoniodelprete10-cloud.github.io/radici-parole/dialetti/ | data/dialetto.csv |
| Grafico 4 – Le lingue da proteggere | https://antoniodelprete10-cloud.github.io/radici-parole/minoranze/ | data/minoranze.csv, data/regioni.geojson |
| Grafico 5 – Lingue e dialetti in Italia, i gruppi (interattivo) | https://antoniodelprete10-cloud.github.io/radici-parole/gruppi/ | data/gruppi.json (dalla carta TCI-CNR, CC BY-SA 4.0) |

## Fonti
- Grafico 1: aree dialettali da «Linguistic map of Italy», Wikimedia Commons (classificazione di Pellegrini, CC BY-SA 4.0: la carta derivata e i suoi dati sono sotto la stessa licenza); Istat 2015 e 2024 (CC BY 4.0); confini Istat via Openpolis (CC BY 4.0); Natural Earth. Isoglosse indicative. Dettagli in `italia-dei-dialetti/README.md`.
- Grafico 2: classificazione dei dialetti di G. B. Pellegrini (1977); esempi ed etimologie da verificare su vocabolari etimologici.
- Grafico 3: Istat, *L'uso della lingua italiana, dei dialetti e delle lingue straniere* – Anno 2024 (persone di 6 anni e più).
- Grafico 4: legge 15 dicembre 1999, n. 482; confini regionali Istat via Openpolis (geojson-italy, CC BY 4.0), coordinate arrotondate al centesimo di grado. Le posizioni dei punti sono approssimative (aree principali delle comunità).

I CSV usano `;` come separatore e la virgola decimale. Per aggiornare un grafico basta modificare il CSV.

## Snippet per il CMS
Ogni snippet contiene l'iframe e lo script inline che adatta l'altezza e passa il tema del sito. Se in un articolo ci sono più dataviz, lo script può restare in ognuna (non lavora due volte) oppure si tiene una volta sola.

### Grafico 1 – L’Italia dei dialetti

```html
<iframe src="https://antoniodelprete10-cloud.github.io/radici-parole/italia-dei-dialetti/" width="100%" height="1940" frameborder="0" scrolling="no" title="L’Italia dei dialetti"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://antoniodelprete10-cloud.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```

### Grafico 2 – Le radici delle nostre parole

```html
<iframe src="https://antoniodelprete10-cloud.github.io/radici-parole/ondate/" width="100%" height="1270" frameborder="0" scrolling="no" title="Le radici delle nostre parole"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://antoniodelprete10-cloud.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```

### Grafico 3 – Il tramonto dei dialetti

```html
<iframe src="https://antoniodelprete10-cloud.github.io/radici-parole/dialetti/" width="100%" height="580" frameborder="0" scrolling="no" title="Il tramonto dei dialetti"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://antoniodelprete10-cloud.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```

### Grafico 4 – Le lingue da proteggere

```html
<iframe src="https://antoniodelprete10-cloud.github.io/radici-parole/minoranze/" width="100%" height="1040" frameborder="0" scrolling="no" title="Le lingue da proteggere"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://antoniodelprete10-cloud.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```

### Grafico 5 – Lingue e dialetti in Italia, i gruppi

```html
<iframe src="https://antoniodelprete10-cloud.github.io/radici-parole/gruppi/" width="100%" height="960" frameborder="0" scrolling="no" title="Lingue e dialetti in Italia, i gruppi"></iframe>
<script>
(function(){if(window.__radarQNv2)return;window.__radarQNv2=1;var O="https://antoniodelprete10-cloud.github.io";var MQ=window.matchMedia("(prefers-color-scheme:dark)");function frames(){return Array.prototype.filter.call(document.getElementsByTagName("iframe"),function(f){return(f.getAttribute("src")||"").indexOf(O+"/")===0;});}function theme(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||t==="light"?t:(MQ.matches?"dark":"light");}function bgOf(el){for(;el&&el.nodeType===1;el=el.parentElement){var c=getComputedStyle(el).backgroundColor;if(c&&c !=="transparent"&&!/rgba\([^)]*,\s*0\)$/.test(c))return c;}return null;}function send(f){try{f.contentWindow.postMessage({sentinel:"radar-qn",type:"theme",theme:theme(),bg:bgOf(f.parentElement)},O);}catch(e){}}function sendAll(){frames().forEach(send);}window.addEventListener("message",function(e){if(e.origin !==O)return;var d=e.data;if(!d||d.sentinel !=="radar-qn"||d.type !=="height")return;frames().forEach(function(f){if(f.contentWindow !==e.source)return;var h=Math.ceil(+d.height);if(h > 0&&20000 > h)f.style.height=h+"px";send(f);});});new MutationObserver(function(){sendAll();setTimeout(sendAll,400);}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});if(MQ.addEventListener)MQ.addEventListener("change",sendAll);})();
</script>
```
