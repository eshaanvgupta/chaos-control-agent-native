export const percent=(value:number)=>(value*100).toLocaleString('en-US',{maximumFractionDigits:1})+'%';

export function saveFile(filename:string,body:string,mimeType='application/json'){
  const href=URL.createObjectURL(new Blob([body],{type:mimeType}));
  const anchor=document.createElement('a');
  anchor.download=filename;anchor.href=href;anchor.click();
  setTimeout(()=>URL.revokeObjectURL(href),1500);
}

export const messageOf=(error:unknown)=>error instanceof Error?error.message:'The rehearsal could not be calculated.';

