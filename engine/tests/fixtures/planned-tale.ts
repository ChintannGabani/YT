// A small story with the whole plan for the story rules. The tests change one thing in it and look if the engine sees it.
// It is only for tests: it has nothing to do with the stories of the channels.
import type { Card, StoryMap, Titles } from '../../src/tale/format.ts';

export const SCRIPT = `# बर्फ़ का डिब्बा

## hook · एक शीशी
> रात, छोटा अस्पताल, बाहर बारिश
**मुन्नी:** काका, सलाम! थानेदार आ गई।
**कथावाचक:** छह साल की मुन्नी को साँप ने काटा था। फिर भी वो हँस रही थी।
**कथावाचक:** नर्स सुधा ने दवा वाला फ़्रिज खोला।
**सुधा:** अरे… शीशी कहाँ गई?
> खाली ख़ाना, फ़र्श पर थोड़ा पानी
**सुधा:** ज़हर की एक ही दवा थी। कौन ले गया उसे?

## time · बारह बजे तक
**कथावाचक:** अस्पताल में उस रात एक ही डॉक्टर थे, डॉक्टर वर्मा।
**डॉक्टर वर्मा:** बारह बजे तक सुई लगनी चाहिए। मैंने एक बच्चा पहले भी खोया है।
**सुधा:** शहर वाले अस्पताल में पूछिए!
**डॉक्टर वर्मा:** पूछ लिया। वहाँ से आने में दो घंटे लगेंगे।
**सुधा:** अलमारी में देखती हूँ।
**कथावाचक:** अलमारी में पट्टियाँ थीं। शीशी नहीं।

## gate · फाटक
> नक्शा: फ़्रिज का कमरा, गलियारा, फाटक
**कथावाचक:** फाटक पर चौकीदार रतन काका बैठते थे। मुन्नी को रोज़ वही सलाम करते थे।
**रतन काका:** हम तो सलाम भी पहले इसी को करते हैं, थानेदार साहिबा को।
**रतन काका:** नौकरी रही, तो इसके स्कूल का बस्ता मैं ही दिलाऊँगा।
**रतन काका:** बिटिया, एक बात बतानी थी…
**सुधा:** बाद में, काका! कोई बाहर गया?
<!-- clue: dark -->
**रतन काका:** नहीं बिटिया। बत्ती गई थी थोड़ी देर। बस।
**सुधा:** बत्ती में ही कोई ले गया होगा। काका, सबके थैले देखिए!
<!-- clue: water -->
**कथावाचक:** सुधा का पैर फ़र्श के पानी में फिसला।
**सुधा:** बारिश का पानी अंदर तक आ गया।

## map · पंद्रह सेकंड
**सुधा:** थैलों में कुछ नहीं। मैं फाटक से फ़्रिज तक दौड़कर देखती हूँ।
> नक्शा: फाटक से फ़्रिज तक की लकीर, घड़ी चलती है
**डॉक्टर वर्मा:** जाने और लौटने में चालीस सेकंड।
**सुधा:** और बत्ती पंद्रह सेकंड के लिए गई थी। इतने में कोई नहीं कर सकता।
**डॉक्टर वर्मा:** तो शीशी अँधेरे से पहले ही जा चुकी थी।
**सुधा:** मैं ग़लत थी। हमने आधा घंटा थैलों में खो दिया।
**डॉक्टर वर्मा:** मैं मुन्नी को अपनी गाड़ी में ले जाता हूँ। यहाँ और इंतज़ार नहीं।

## breath · थानेदार
**मुन्नी:** काका, आप रो रहे हो?
**रतन काका:** नहीं रे। आँख में बारिश चली गई।
**मुन्नी:** डरो मत। मैं थानेदार हूँ ना।

## think · फ़र्श
<!-- stop -->
**कथावाचक:** ज़रा सोचिए। पानी फ़्रिज के नीचे था, दरवाज़े के पास नहीं। आप क्या देखते?
> 5 सेकंड चुप
**सुधा:** पानी बाहर से नहीं आया। देखूँ, फ़्रिज ठंडा है?

## truth · तार
<!-- answer -->
> फ़्रिज के पीछे एक फ़ोन का चार्जर
**सुधा:** ये तो गरम है। और इसके तार की जगह… काका का चार्जर लगा है।
**रतन काका:** शाम को घर फ़ोन करना था, बिटिया।
**रतन काका:** बोलने गया था, पर तुम फ़ोन पर चिल्ला रही थीं।
**रतन काका:** नौकरी चली जाती मेरी।
**सुधा:** और दवा?
**रतन काका:** दवा ख़राब हो जाती। इसलिए मैंने कुल्फ़ी वाले के बर्फ़ के डिब्बे में रख दी। फाटक पर ही है।
> सुधा फाटक की तरफ़ दौड़ती है
**डॉक्टर वर्मा:** गाड़ी रोको! सुई यहीं लगेगी।

## salute · सलाम
**सुधा:** काका, वो मर सकती थी। मैं आधे घंटे से मर रही हूँ।
**रतन काका:** ग़लती मेरी है। अब से कुछ नहीं छुपाऊँगा। पहले बोलूँगा, फिर डरूँगा।
> सुबह। मुन्नी बिस्तर पर बैठी है, काका दरवाज़े पर
**मुन्नी:** काका… सलाम!
> 4 सेकंड चुप
<!-- comment -->
<!-- like -->
**कथावाचक:** आपने किससे सच छुपाया, डर के मारे?
<!-- bridge -->
**कथावाचक:** अगली बार, एक कुआँ, जो रात में गाता है।
`;

export const CARD: Card = {
  title: 'बर्फ़ का डिब्बा', genre: 'suspense', strange: 'एक बंद फ़्रिज से ज़हर की इकलौती दवा ग़ायब है।', question: 'दवा कौन ले गया, और कहाँ है?', stake: { who: 'मुन्नी', loses: 'उसकी जान', until: 'रात बारह बजे तक' }, truth: 'चौकीदार रतन काका ने दवा बर्फ़ के डिब्बे में रखी, क्योंकि उन्होंने फ़्रिज का तार निकाल दिया था।', why: 'उन्हें डर था कि नौकरी चली जाएगी।', feeling: 'राहत और गला भर आना',
  people: [
    { id: 'munni', name: 'मुन्नी', role: 'छह साल की बच्ची', center: true, wants: 'घर जाना', knows: 'काका रोते हैं', does: 'salutes', enters: { part: 'hook', words: 'थानेदार आ गई' }, first: { part: 'hook', words: 'काका, सलाम' }, back: { part: 'salute', words: 'काका… सलाम' } },
    { id: 'sudha', name: 'सुधा', role: 'नर्स', wants: 'दवा ढूँढना', does: 'runs the way herself', enters: { part: 'hook', words: 'नर्स सुधा ने' }, first: { part: 'hook', words: 'कौन ले गया उसे' }, back: { part: 'salute', words: 'मैं आधे घंटे से मर रही हूँ' } },
    { id: 'varma', name: 'डॉक्टर वर्मा', role: 'डॉक्टर', wants: 'बच्ची को बचाना', fears: 'एक और बच्चा खोना', enters: { part: 'time', words: 'एक ही डॉक्टर थे' }, first: { part: 'time', words: 'बारह बजे तक सुई' }, back: { part: 'truth', words: 'सुई यहीं लगेगी' } },
    { id: 'ratan', name: 'रतन काका', role: 'चौकीदार', wants: 'नौकरी बचाना', hides: 'he pulled the plug of the fridge', knows: 'where the medicine is', does: 'salutes the child first', enters: { part: 'gate', words: 'फाटक पर चौकीदार रतन काका' }, first: { part: 'gate', words: 'बत्ती गई थी थोड़ी देर' }, back: { part: 'salute', words: 'पहले बोलूँगा, फिर डरूँगा' } },
  ],
  clues: [{ id: 'water', text: 'पानी फ़्रिज के नीचे है', steps: [{ is: 'plant', part: 'gate', words: 'पैर फ़र्श के पानी में फिसला' }, { is: 'believed', part: 'gate', words: 'बारिश का पानी अंदर तक' }, { is: 'chance', part: 'think', words: 'आप क्या देखते' }, { is: 'test', part: 'think', words: 'देखूँ, फ़्रिज ठंडा है' }, { is: 'result', part: 'truth', words: 'ये तो गरम है' }], unknown: 'who pulled the plug' }, { id: 'dark', text: 'बत्ती पंद्रह सेकंड के लिए गई', steps: [{ is: 'plant', part: 'gate', words: 'बत्ती गई थी थोड़ी देर' }, { is: 'decision', part: 'gate', words: 'सबके थैले देखिए' }, { is: 'test', part: 'map', words: 'दौड़कर देखती हूँ' }, { is: 'result', part: 'map', words: 'इतने में कोई नहीं कर सकता' }] }],
  simpler: [{ answer: 'चोरी', closed: 'थैलों में कुछ नहीं' }, { answer: 'अलमारी में', closed: 'अलमारी में शीशी नहीं' }, { answer: 'शहर से लाओ', closed: 'दो घंटे लगेंगे' }],
  choices: [{ who: 'रतन काका', does: 'hides the medicine and says nothing', goal: 'save the medicine and the job', price: 'the child could die', simpler: 'tell the nurse at once', fails: 'he went to her, but she was shouting into the phone, and he is afraid for his job', then: 'half an hour is lost', said: { part: 'truth', words: 'पर तुम फ़ोन पर चिल्ला' }, root: { part: 'gate', words: 'नौकरी रही, तो इसके' }, tried: { part: 'gate', words: 'एक बात बतानी थी' } }],
  contact: [], promises: [],
  claims: [{ text: 'somebody took it in the dark', who: 'सुधा', is: 'guess', part: 'gate', words: 'बत्ती में ही कोई ले गया', other: 'it was gone before the dark', by: [{ part: 'gate', words: 'बत्ती गई थी थोड़ी देर' }], sure: { part: 'map', words: 'मैं ग़लत थी' }, wrong: true }, { text: 'the water came out of the fridge', who: 'सुधा', is: 'guess', part: 'think', words: 'पानी बाहर से नहीं आया', other: 'the rain came in', by: [{ part: 'gate', words: 'पैर फ़र्श के पानी में' }, { part: 'think', words: 'दरवाज़े के पास नहीं' }], sure: { part: 'truth', words: 'ये तो गरम है' } }],
  moves: { people: [{ who: 'रतन काका', steps: [{ at: '22:45', place: 'the gate', does: 'he sits there' }, { at: '22:50', place: 'the fridge', busy: 40, does: 'he takes the bottle out' }, { at: '22:52', place: 'the gate', does: 'he puts it on the ice' }] }], ways: [{ from: 'the gate', to: 'the fridge', seconds: 20 }], things: [{ what: 'the bottle', steps: [{ at: '20:00', with: 'the fridge' }, { at: '22:50', with: 'रतन काका' }, { at: '22:53', with: 'the gate' }] }] },
  leads: [{ who: 'सुधा', points: 'the hospital in the city', knew: 'that they have this medicine', said: { part: 'time', words: 'शहर वाले अस्पताल में पूछिए' }, then: 'blocked', by: { part: 'time', words: 'दो घंटे लगेंगे' } }],
  go: { learned: { part: 'truth', words: 'फाटक पर ही है' }, moves: { part: 'truth', words: 'सुधा फाटक की तरफ़ दौड़ती' }, told: [{ part: 'truth', words: 'नौकरी चली जाती मेरी', changes: 'she stops asking why and asks where' }, { part: 'truth', words: 'बर्फ़ के डिब्बे में रख दी', changes: 'she runs to the gate, the car stops' }] },
  obvious: [{ what: 'ask the big hospital', who: 'सुधा', said: { part: 'time', words: 'शहर वाले अस्पताल में पूछिए' }, result: { part: 'time', words: 'दो घंटे लगेंगे' } }, { what: 'look in the cupboard', who: 'सुधा', said: { part: 'time', words: 'अलमारी में देखती हूँ' }, result: { part: 'time', words: 'पट्टियाँ थीं। शीशी नहीं' } }, { what: 'ask the guard', who: 'सुधा', said: { part: 'gate', words: 'काका, कोई बाहर गया' }, result: { part: 'gate', words: 'नहीं बिटिया' } }],
  hook: { human: { part: 'hook', words: 'काका, सलाम' }, breaks: { part: 'hook', words: 'शीशी कहाँ गई' }, question: { part: 'hook', words: 'कौन ले गया उसे' } },
  clock: { until: 'after midnight the child cannot be saved', steps: [{ part: 'time', words: 'बारह बजे तक सुई', changes: 'they ask the big hospital' }, { part: 'map', words: 'आधा घंटा थैलों में', changes: 'the search changes its direction' }, { part: 'map', words: 'यहाँ और इंतज़ार नहीं', changes: 'the doctor gives up his post and drives' }] },
  theories: [{ text: 'somebody stole it in the dark', support: { part: 'gate', words: 'बत्ती में ही कोई ले गया' }, test: { part: 'map', words: 'इतने में कोई नहीं कर सकता' } }, { text: 'somebody of the hospital took it before', support: { part: 'gate', words: 'नहीं बिटिया' }, test: { part: 'truth', words: 'और दवा' } }, { text: 'the guard saved it and is ashamed', support: { part: 'gate', words: 'पैर फ़र्श के पानी में' }, test: { part: 'truth', words: 'ये तो गरम है' }, true: true }],
  accidents: [{ what: 'the light goes out for 15 seconds', kind: 'accident', needed: false }, { what: 'the guard charges his phone at the fridge', kind: 'decision', needed: false }, { what: 'the only bottle', kind: 'routine', needed: true, said: { part: 'hook', words: 'एक ही दवा थी' } }],
  bond: { who: 'मुन्नी और रतन काका', moment: { part: 'gate', words: 'थानेदार साहिबा को' }, again: { part: 'salute', words: 'काका… सलाम' } },
  wrong: { who: 'सुधा', believes: { part: 'gate', words: 'बत्ती में ही कोई ले गया' }, costs: 'half an hour with the bags', admits: { part: 'map', words: 'मैं ग़लत थी' } },
  route: { places: [{ part: 'gate', words: 'फ़्रिज का कमरा' }, { part: 'gate', words: 'गलियारा' }, { part: 'gate', words: 'फाटक पर चौकीदार' }], ways: [{ id: 'gate-fridge', from: 'the gate', to: 'the fridge and back', seconds: 40 }], proofs: [{ way: 'gate-fridge', between: 15, says: 'impossible', part: 'map' }], decides: { part: 'map', words: 'इतने में कोई नहीं कर सकता' }, without: 'without the way nobody knows that it was gone before the dark' },
  peak: 'truth', hurt: [{ who: 'सुधा', by: 'रतन काका', says: { part: 'salute', words: 'वो मर सकती थी' }, change: { part: 'salute', words: 'अब से कुछ नहीं छुपाऊँगा' } }], last: { from: { part: 'hook', words: 'काका, सलाम' }, to: { part: 'salute', words: 'काका… सलाम' }, means: 'first a game, now she lives' },
  times: { events: [{ id: 'dark', what: 'the light goes out', real: '23:05:00' }, { id: 'light', what: 'the light is back', real: '23:05:15' }], lasts: [{ what: 'dark', from: '23:05:00', to: '23:05:15', seconds: 15 }], order: ['dark', 'light'] },
};
export const MAP: StoryMap = {
  main: 'who', questions: [{ id: 'who', text: 'दवा कौन ले गया?' }, { id: 'dark', text: 'अँधेरे में क्या हुआ?' }, { id: 'why', text: 'काका क्यों रोते हैं?' }],
  beats: [
    { part: 'hook', change: 'the only medicine is gone', kind: 'question', opens: ['who'], tools: ['clock'] },
    { part: 'time', change: 'no help from outside in time', kind: 'danger', tools: ['clock'] },
    { part: 'gate', change: 'nobody went out, but the light was off', kind: 'clue', opens: ['dark'], tools: ['plain'], how: 'interview', because: 'whoever took it must pass the gate' },
    { part: 'map', change: 'nobody could do it in the dark', kind: 'turn', closes: ['dark'], tools: ['wrong', 'exits'], how: 'reconstruction', because: 'the bags were empty', next: 'the doctor wants to drive, Sudha must find it now' },
    { part: 'breath', change: 'the child comforts the guard', kind: 'breath', opens: ['why'], tools: ['breath'] },
    { part: 'think', change: 'the water does not come from outside', kind: 'question', how: 'observation', because: 'it was gone before the dark, so the fridge itself is the place', tools: ['plain'] },
    { part: 'truth', change: 'the guard pulled the plug and saved the medicine', kind: 'answer', closes: ['who'], how: 'object', because: 'the fridge is warm', tools: ['flip'], next: 'the car must stop, will the child live?' },
    { part: 'salute', change: 'she lives and salutes him', kind: 'heart', closes: ['why'], tools: ['heart'] },
  ],
};
export const TITLES: Titles = { titles: [{ text: 'बंद फ़्रिज… और दवा ग़ायब' }, { text: 'एक शीशी, एक रात' }, { text: 'दवा कौन ले गया?' }], chosen: 0, thumbs: [{ picture: 'खाली फ़्रिज', words: 'ग़ायब' }], chosenThumb: 0, promise: { text: 'where is the medicine', shown: 'hook', answered: 'truth' } };
