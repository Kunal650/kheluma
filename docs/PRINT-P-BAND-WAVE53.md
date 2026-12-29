# Print P-Band Aur — Wave 53 Task 329

> **Wave 55 sweep note:** Wave 54 mein print guard ka koi
> kinara nahi badla — neeche ki seema ab bhi waisi hai.
> Neeche "board numbers nahi badle, kuch push nahi hua"
> integration se pehle ki haalat hai — Wave 53 integration
> ho gaya hai, current board `docs/BOARD.md` par hai. Ye
> doc us samay ka record hai. Asal print ab bhi UNTESTED
> hai.

Wave 52 mein xmp/li/dd/dt/search ka p-band aur
rb/rtc implied end tag band hua tha
(`docs/PRINT-BASEFONT-WAVE52.md`). Is task mein
p-element band hone (implied `</p>`) se jude aur
chhed jaanche gaye: button/address/article/
aside/block-div jaise p-band karne wale tatva,
scope seema (button scope), aur nakli shield p
ke andar/bahar. Address/article/aside/div samet
saare p-band tatva aur button/applet/marquee/
object scope seema sahi nikli (pin test mein
bandhi hai). Chhed caption seema se mile; har ek
pehle synthetic case chala kar saabit kiya gaya
(purana guard PASS, jabki kagaz par safed
chhapta), phir `test/print-guard-core.mjs` mein
band kiya gaya.

**Sach board: users 0 · revenue ₹0 · cost ₹0 ·
pilot gate 0/10. Asal print abhi UNTESTED hai** —
ye CSS-level sim hai, kagaz par kuch chhapa nahi
hai. Guard PASS hone se print PASS nahi hota;
toner, kagaz, printer-PC ki Hindi font,
background-graphics setting aur ek-page fit asal
print par hi sach honge. Is fix se koi kamai ka
daava nahi hai.

## Chhed jo mile (purana guard PASS deta tha)

1. **Caption band hone par andar ka p girta hai.**
   Caption button-scope seema hai. Desc/mtext/
   foreignObject/annotation-xml ke andar
   `table>caption>p` ke baad caption/col/
   colgroup/tbody/td/tfoot/th/thead/tr token aaye
   ya `</table>` aaye to browser in-caption mode
   mein caption p samet band kar deta hai, isliye
   uske baad `</desc>` integration band karke
   wapas foreign jagah kar deta hai — wahan ka
   link shield nakli hai aur CDATA asal hai,
   uske peeche chhupa kaala shield bhi nakli hai.
   Purana guard td/caption ko p ke andar rakh kar
   `</table>`/`</desc>` rok deta tha aur nakli
   shield asal maan kar PASS deta tha. Yahi roop
   SVG style ke andar bhi tha:
   `style>desc>table>caption>p></table></desc>` ke
   baad CDATA ka safed rule adrishya tha (purana
   PASS) aur kaala rule nakli shield tha. Meta
   scan mein bhi caption band na hone se CDATA ke
   andar ka meta text ghoshna maan liya jaata tha;
   ab woh text hai, aur caption ke andar (band
   hone se pehle) CDATA bogus hai aur meta ghoshna
   hai. Fix teeno scanner (element, SVG style,
   meta) mein hai kyunki teeno ek hi stack niyam
   (`applyImpliedCloses`/`popForEndTag`) chalate
   hain. Caption ke andar nested table asal hai
   (table token caption band nahi karta), inner
   table ke caption ka td inner table mein jaata
   hai, aur integration seema ke paar wala caption
   nahi girta.
2. **Table ke andar table purani table band karta
   hai.** Td/th/caption ke bina doosra table token
   (`table>p>table`, `table>div>p>table`,
   `table>button/applet/tbody/tr/colgroup>table`)
   purani table beech ke p/div/button samet band
   karke nayi table banata hai. Purana guard
   nested table rakh kar ek `</table>` ke baad
   bhi `</desc>` rok deta tha aur nakli shield
   asal maan kar PASS deta tha. Td/caption ke
   andar nested table asal hai, integration
   seema ke paar wali table nahi girti.
3. **`</table>` aur select-in-table seema.**
   `</table>` caption/select/object/marquee/
   applet ke peeche bhi table band karta hai, aur
   select in table mein caption/table/tbody/td/
   tfoot/th/thead/tr token select band karke
   dobara chalta hai. Purana guard inhe seema
   maan kar `</table>` rok deta tha
   (`table>object></table></object></desc>` ke
   baad nakli shield asal maan kar PASS), aur
   `table>select>table` ke andar ka asal shield
   jhootha fail deta tha. Saade select (table
   sandarbh ke bina) ke andar table token ab bhi
   ignore hai, wahan ka shield nakli hai.
4. **Select ke andar plaintext meta scan rokta
   tha.** Select ke andar plaintext token ignore
   hai, par meta scan wahan ruk jaata tha, isliye
   `mtext>select>plaintext></select>` ke baad wala
   meta ghoshna dikhta hi nahi tha aur café jaal
   PASS de deta tha. Ab plaintext select ke andar
   ignore hai; baaki jagah uske baad sab text hai
   (plaintext p band karta hai par uske baad sab
   text hai, isliye stack par uska aur asar nahi
   hai).

Saath mein jhoothe fail band hue: button-button
scope seema (applet/caption/marquee/object/
table/td) ke paar wala button nahi girta (button
p band nahi karta; scope mein ho to pehla button
implied end tag se p samet girta hai), doosra
form poora ignore hai (p nahi girta), option/
optgroup sirf current node giraata hai, li/dd/dt
special tatva (address/div/p ke alawa) ke peeche
nahi girta, aur a marker seema (applet/caption/
marquee/object/td/th) ke paar nahi girta.

Pin kiye gaye roop (chhed nahi the, ab test mein
bandhe hain): address/article/aside/blockquote/
center/details/dialog/dir/div/dl/fieldset/
figcaption/figure/footer/form/h1–h6/header/
hgroup/hr/listing/main/menu/nav/ol/p/pre/search/
section/summary/table/ul/xmp/li/dd/dt desc aur
mtext dono mein p band karte hain;
button/applet/marquee/object/isindex/frameset p
band nahi karte; seema ke bahar wala p andar ke
div se band nahi hota, seema ke andar wala hota
hai; shield p ke andar, seema ke andar, aur p
band hone ke baad desc ke andar asal hai; `</p>`
button scope ke paar wala p band nahi karta;
`</form>` sirf form hataata hai, p khula rehta
hai; foreign address/button aam tatva hain,
andar ka integration shield asal hai; nested svg
ka address p band nahi karta, div breakout karke
band karta hai.

## Asal page par leak

Koi nahi mila. Saari asal pages par naya guard
chalaya gaya — unresolved/missing/external 0,
print ullanghan 0, inline ullanghan 0. Asal pages
mein caption/select-in-table ya integration point
ke andar aisa kuch hai hi nahi (svg sirf QR wala
hai). Isliye kisi page ka screen ya print CSS
nahi badla — screen roop untouched. Badlaav sirf
guard core, nayi test file aur ye doc hai.

## Mutation proof

- `test/print-p-band-wave53.test.mjs` ka mutation
  test saaf synthetic page mein chhah tarah ke
  leak (caption p td nakli shield, caption p
  `</table>` nakli shield, table p table nakli
  shield, table object `</table>` nakli shield,
  table select `</table>` nakli shield, style
  caption CDATA safed rule) daal kar guard fail,
  restore par pass saabit karta hai.
- Asal page par bhi asthaayi leak daal kar
  jaancha gaya: `poster.html` mein
  `.x-mut53{color:#fff}` ke saath desc table
  caption p td CDATA nakli shield,
  `.y-mut53{color:#fff}` ke saath desc table p
  table CDATA nakli shield, aur `.z-mut53` print
  shield ke saath style desc table caption p
  `</table>` CDATA safed rule daala — print guard
  fail hua (3 ullanghan pakde gaye); file asal
  haalat mein restore ki (sha256 hash
  `06dad051…` mila kar jaancha) — guard phir
  pass, 0 ullanghan.

## Test count

- `node --test test/print-p-band-wave53.test.mjs`:
  **6 tests, 6 pass**.
- Saare print sambandhit test ek saath (Wave 53 +
  52 + 51 + 50 + 49 + 48 + 47 + 46 + 45 + 44 + 43
  + 42 + 41 + 40 + 39 + 38 + contrast guard +
  print-qr scheme + print-qr + checklist B&W sim
  + pilot checklist print docs): **258 tests,
  258 pass**.
- Board/ledger/README/CHANGELOG numbers nahi
  badle, kuch push nahi hua, koi commit nahi.

## Sim ki seema (honest)

- Namespace stack asal tree construction ka saral
  roop hai: adoption agency (formatting tatva ke
  end tag), table foster parenting aur table
  insertion mode ka poora niyam (in table body/
  row/cell/colgroup clearing ke baaki roop),
  frameset document ka poora niyam, active
  formatting element aur form pointer ka poora
  niyam nahi hai. Caption band, table-ke-andar-
  table aur select-in-table ke upar wale roop ab
  hain; baaki uljhi table nesting mein guard kuch
  roopon mein sakht (fail-closed) ho sakta hai.
  Saadi HTML jagah mein frameset token pehle
  jaisa ginna jaata hai; sirf foreign/integration
  ke neeche woh ignore hai. Select ka purana
  in-select model hai; naye customizable-select
  vyavhaar guard mein nahi hai. Aisi uljhi hui
  nesting likho hi mat — guard kuch roopon mein
  sakht (fail-closed) ho sakta hai, chupchaap
  pass nahi.
- Noscript/template/foreign meta ab bhi ambiguous
  fail-closed hai kyunki browser alag-alag maante
  hain. Shadow DOM aur nested document
  (iframe/object/embed/frame) guard naap nahi
  sakta, isliye woh hamesha fail-closed hain;
  foreign iframe/object/frame (svg/math ke andar)
  nested document nahi maana jaata.
- Selector exact milaan par hai (Wave 37 se):
  zyada specific print override kam specific
  screen rang ko dhakta ho to bhi guard fail
  karega.
- Emoji, canvas bitmap, JS se bane inline style
  aur shadow DOM ke adopted stylesheet guard ke
  bahar hain.
- Asal print UNTESTED hai: pehla asal print pilot
  se pehle kisi asal printer par karke dekhna hai
  (B&W, background graphics band karke bhi ek
  copy). Users 0, revenue ₹0, pilot gate 0/10.
