export const fields = {name:"Name",domain:"Domain",visa_status:"Visa status",status:"Pipeline status",senior_recruiter:"Senior recruiter"};
export function filters(input:Record<string,unknown>) {
  const result:Record<string,string> = {};
  for(const key of Object.keys(fields)){
    const value=input[key];
    if(typeof value==="string" && value.trim()) result[key]=value.trim().slice(0,100);
  }
  return result;
}
export function SearchFields({values={}}:{values?:Record<string,string>}) {
  return <>{Object.entries(fields).map(([key,label])=>
    <label key={key}>{label}<input name={key} maxLength={100} defaultValue={values[key]} /></label>)}</>;
}
