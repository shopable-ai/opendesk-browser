// OpenDesk Market Intelligence — offline only; no network, no data redistribution.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
function analyzeSnapshot(input) {
  if (!input || !Array.isArray(input.extensions) || !Number.isFinite(Date.parse(input.generatedAt))) throw Error("Invalid snapshot or date");
  const map=new Map();let invalid=0,duplicates=0,conflicts=0;
  for(const x of input.extensions){
    if(!x || !/^[a-p]{32}$/.test(x.id)||typeof x.name!=="string"||!Number.isSafeInteger(x.users)||x.users<0){invalid++;continue;}
    const e={id:x.id,name:x.name,users:x.users,rating:typeof x.rating==="number"&&x.rating>=0&&x.rating<=5?x.rating:null,ratingCount:Number.isSafeInteger(x.ratingCount)&&x.ratingCount>=0?x.ratingCount:null,categories:Array.isArray(x.categories)?[...new Set(x.categories.filter(c=>typeof c==="string"))].sort():[]};
    if(map.has(e.id)){duplicates++;if(JSON.stringify(map.get(e.id))!==JSON.stringify(e))conflicts++;continue;}
    map.set(e.id,e);
  }
  if(conflicts)throw Error("Conflicting duplicate IDs: "+conflicts);
  const rows=[...map.values()].sort((a,b)=>b.users-a.users||a.id.localeCompare(b.id)).map((x,i)=>({...x,sampleRank:i+1}));
  const categoryMembership={};for(const r of rows)for(const c of r.categories)categoryMembership[c]=(categoryMembership[c]||0)+1;
  const thresholds=[10000000,1000000,100000,10000,0];
  return {rows,summary:{sourceObservedAt:input.generatedAt,candidateCount:input.candidateCount??null,inputRows:input.extensions.length,uniqueRows:rows.length,invalid,duplicates,conflicts,missingRating:rows.filter(x=>x.rating===null).length,missingRatingCount:rows.filter(x=>x.ratingCount===null).length,categoryMembership,userBands:thresholds.map((min,i)=>({min,maxExclusive:i===0?null:thresholds[i-1],count:rows.filter(x=>x.users>=min&&(i===0||x.users<thresholds[i-1])).length})),lowestUsers:rows.at(-1)?.users??null,scope:"category-discovery sample, not complete global rank"}};
}
const [inputPath, summaryPath, privateRankPath] = process.argv.slice(2);
if (!inputPath || !summaryPath) { console.error('Usage: node analyze-snapshot.mjs INPUT_JSON SUMMARY_JSON [PRIVATE_RANK_JSON]'); process.exit(2); }
const bytes=readFileSync(inputPath); const data=JSON.parse(bytes.toString('utf8')); const {rows,summary}=analyzeSnapshot(data);
summary.fileSha256=createHash('sha256').update(bytes).digest('hex');
summary.gitBlobSha=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\\0'.replace('\\0','\0'))).update(bytes).digest('hex');
summary.lowRatedCandidateCount=rows.filter(r=>r.users>=100000&&r.rating!==null&&r.rating<=3.5&&r.ratingCount!==null&&r.ratingCount>=100).length;
writeFileSync(summaryPath, JSON.stringify(summary,null,2)+'\n');
if(privateRankPath)writeFileSync(privateRankPath,JSON.stringify({scope:summary.scope,sourceObservedAt:summary.sourceObservedAt,rows},null,2)+'\n');
