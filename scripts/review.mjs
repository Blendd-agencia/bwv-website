// The examples are only used by the unlisted review pages.
export function withExamples(source){
  const data=structuredClone(source)
  data.jobs??=[]
  data.jobs.push({
    title:'Tax Consultant (Fictional vacancy)',
    location:'Lisbon, Portugal', contract:'Permanent contract', schedule:'Full-time',
    salary:'€28,000 – €34,000',
    responsibilities:[
      'Prepare tax returns for Portuguese and international clients.',
      'Review VAT reconciliations and explain discrepancies to clients.',
      'Help clients plan for upcoming tax deadlines.'
    ],
    profile:[
      'A degree in Accounting, Economics or Management.',
      'At least three years of experience in tax advisory.',
      'Fluency in Portuguese and English.'
    ],
    offer:['Hybrid working in Lisbon.','Health insurance and a training allowance.']
  })
  const photo=(group,i)=>'/media/'+group+'-0'+i+'.jpg'
  const team=i=>photo('teambuilding',i)
  const party=i=>photo('christmas',i)
  data.albums??=[]
  for(const [event,photos] of [
    ['Community Day',[team(4),team(1),team(3)]],
    ['Winter Gathering',[party(5),party(3),party(1),party(4)]],
    ['Summer Picnic',[team(2),team(5),team(1)]]
  ]){
    const title=event+' (Fictional album)'
    data.albums.push({name:title,title,photos,published:true,featured:false})
  }
  data.videos??=[]
  data.videos.push({id:'p1MZodX89hs',title:'Team Stories (Sample video)',cover:team(1)})
  return data
}
