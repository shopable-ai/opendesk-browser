import {showPageToast} from '../../../src/scripting/user-scripts/page-toast.js';

const id='cookie-page-import';
const messages={
  pending:{message:'请在侧栏查看',variant:'info'},
  success:{variant:'success'},
  cancelled:{message:'已取消',variant:'info'},
  failed:{message:'操作失败',variant:'error'},
  unknown:{message:'结果未知，请先在 Cookie Editor 核对',variant:'warning'}
};

export function createCookiePageImportFeedback(document){
  return {
    clear(){showPageToast({id},'dismiss',document);},
    show({outcome,verified,skipped}){
      if(!Object.hasOwn(messages,outcome))return;
      const presentation=messages[outcome];
      const message=outcome==='success'?`已核实写入 ${verified} 条，跳过已有 ${skipped} 条。`:presentation.message;
      showPageToast({id,...presentation,message,position:'bottom-right',offset:20,
        duration:5000,dismissible:true,countdown:true},'show',document);
    }
  };
}
