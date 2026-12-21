// Shows a testimonial widget where its script tag is:
// <script async src="https://…/embed.js" data-widget="…"></script>
;(function () {
  var script = document.currentScript
  var id = script && script.getAttribute('data-widget')
  if (!id) return

  var origin = new URL(script.src).origin
  var frame = document.createElement('iframe')
  frame.src = origin + '/embed/' + encodeURIComponent(id)
  frame.title = 'Customer testimonials'
  frame.scrolling = 'no'
  // No height until the widget reports one, so a deleted widget leaves no gap.
  frame.style.cssText = 'display:block;width:100%;height:0;border:0'

  window.addEventListener('message', function (event) {
    if (event.source !== frame.contentWindow || event.origin !== origin) return
    var message = event.data
    if (message && message.type === 'testimonials:height' && message.height >= 0) frame.style.height = Number(message.height) + 'px'
  })
  script.after(frame)
})()
