/**
 * Inline <head> script (runs before React hydrates).
 *
 * 1. Sets <html lang> from the URL locale (/fr/... → "fr"). The root layout is static and
 *    always rendered lang="en"; on /fr pages Chrome then treated French pages as English and,
 *    for users with "always translate English" on, auto-translated them.
 * 2. Browser translators (Chrome / Google Translate, Edge, Safari) replace React's text nodes
 *    with their own <font> wrappers. When React later re-renders (e.g. switching to
 *    "Créer un compte") it calls removeChild / insertBefore on nodes that are no longer where it
 *    left them → "NotFoundError: Failed to execute 'removeChild' on 'Node'" → error boundary.
 *    These guards turn that impossible DOM operation into a safe no-op / append instead of a
 *    crash (well-known workaround, facebook/react#11538).
 */
export const BROWSER_TRANSLATE_GUARD_SCRIPT = `(function(){
try{
  var m=location.pathname.match(/^\\/(en|fr)(?=\\/|$)/);
  var c=m?null:document.cookie.match(/(?:^|;\\s*)NEXT_LOCALE=(en|fr)/);
  var l=m?m[1]:(c?c[1]:null);
  if(l)document.documentElement.lang=l;
}catch(e){}
try{
  if(typeof Node==='function'&&Node.prototype&&!Node.prototype.__hyTranslateGuard){
    Object.defineProperty(Node.prototype,'__hyTranslateGuard',{value:true});
    var rc=Node.prototype.removeChild;
    Node.prototype.removeChild=function(child){
      if(child&&child.parentNode!==this){
        if(child.parentNode){return child.parentNode.removeChild(child);}
        return child;
      }
      return rc.apply(this,arguments);
    };
    var ib=Node.prototype.insertBefore;
    Node.prototype.insertBefore=function(node,ref){
      if(ref&&ref.parentNode!==this){return ib.call(this,node,null);}
      return ib.apply(this,arguments);
    };
  }
}catch(e){}
})();`;
