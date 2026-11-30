import {defineUnlistedScript} from 'wxt/utils/define-unlisted-script';
import {registerDefaultPreinstall} from '../sidebar-tools/preinstall-intent.js';
import {resumeDefaultPreinstall} from '../sidebar-tools/default-preinstall.js';

// Trusted packaged classic script, outside the 320 KiB SW main bundle.
// It verifies and saves official packages through the original installer,
// but never runs tool JS, creates an iframe, or grants a site.
export default defineUnlistedScript(()=>{
  const options={api:chrome,lockManager:globalThis.navigator?.locks};
  const resume=()=>resumeDefaultPreinstall(options)
    .catch(error=>console.error('Official preinstall recovery',error));
  chrome.runtime.onInstalled?.addListener(details=>{
    if(['install','update'].includes(details.reason)){
      void registerDefaultPreinstall({...options,reason:details.reason})
        .then(resume)
        .catch(error=>console.error('Official bootstrap intent',error));
    }
  });
  // A Worker restart can resume persisted intent. The installer still
  // validates history and preserves user choices before any write.
  void resume();
});
