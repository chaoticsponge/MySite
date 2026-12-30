// Dotted world map of page views per country, with a circle for each city. Totals come from the analytics Worker.
// Dot positions were made from Natural Earth's public domain country shapes:
// two base-36 digits for the column, then two for the row.
(function () {
  const root = document.getElementById("visitors");
  if (!root) return;
  const STEP = 8.6, WIDTH = 1000, HEIGHT = 420.8;
  const DOTS = {
    "-": "210s",
    "AD": "1m0d",
    "AE": "220l",
    "AF": "260g270g240h250h260h250i260i",
    "AG": "120o",
    "AI": "120n",
    "AL": "1r0f",
    "AM": "1z0e",
    "AO": "1q0z1s0z1q101r101s101q111r111s111q121r121s121p131q131r131s13",
    "AR": "1116121610171117121711181218131814181019111912191319111a121a131a101b111b121b131b111c121c131c141c101d111d121d111e121e111f121f111g121g111h121i",
    "AS": "0312",
    "AT": "1p0b1q0b",
    "AU": "2s112t112v112q122s122v122p132q132r132s132t132v132p142q142r142s142t142u142v142w142m152n152o152p152q152r152s152t152u152v152w152m162n162o162p162q162r162s162t162u162v162w162x162l172m172n172o172p172q172r172s172t172u172v172w172x172m182n182o182p182q182r182s182t182u182v182w182x182l192m192n192o192p192q192r192s192t192u192v192w192m1a2n1a2r1a2s1a2t1a2u1a2v1a2w1a2s1b2t1b2u1b2s1c2t1c2u1c2t1e",
    "AW": "0z0q",
    "AX": "1r06",
    "AZ": "200e",
    "BA": "1r0e",
    "BB": "130q",
    "BD": "2d0l2e0l",
    "BE": "1n0a",
    "BF": "1l0q1k0r",
    "BG": "1s0d1t0d",
    "BH": "210k",
    "BI": "1v0x",
    "BJ": "1m0r",
    "BL": "110m",
    "BM": "120i",
    "BN": "2n0u",
    "BO": "1011101211121212101311131213101411141214131410151115",
    "BR": "110u120u150u0z0v110v130v140v150v100w110w120w130w140w150w0z0x100x110x120x130x140x150x160x170x180x0z0y100y110y120y130y140y150y160y170y180y190y1a0y0y0z0z0z100z110z120z130z140z150z160z170z180z190z0z1010101110121013101410151016101710181019101a10111112111311141115111611171118111911131214121512161217121812191213131413151316131713181314141514161417141814191413151415151516151715181515161616171615171518161814191519",
    "BS": "0x0l",
    "BT": "2e0k",
    "BW": "1t141s151t151s161t161u161s17",
    "BY": "1t081u081s091t09",
    "BZ": "0u0o",
    "CA": "0u000y000z00100012000s010t010u010y010z01110112010u020v020w020z0211021202130214020n030o030p030q030r030s030v030x030y030z03100314030m040n040o040p040q040r040s040t040u040v040w040x040y040z041004130414040l050m050n050o050p050q050r050s050t050u050v050w050x050l060m060n060o060p060q060r060s060t060u060v060w06120613060m070n070o070p070q070r070s070t070u070v070w0711071207130714070n080o080p080q080r080s080t080u080v080w080x080y080z08110812081308140815080m090n090o090p090q090r090s090t090u090v090w090x090y091009110912091309140915090m0a0n0a0o0a0p0a0q0a0r0a0s0a0t0a0u0a0v0a0w0a0x0a0y0a0z0a100a110a120a0x0b0y0b0z0b100b110b120b0y0c0z0c100c110c130c0x0d",
    "CD": "1s0u1t0u1u0u1v0u1r0v1s0v1t0v1u0v1v0v1s0w1t0w1u0w1r0x1s0x1t0x1u0x1q0y1r0y1s0y1t0y1u0y1v0y1r0z1t0z1u0z1t101u10",
    "CF": "1s0s1t0s1q0t1r0t1s0t1t0t1r0u",
    "CG": "1q0v1r0w1p0x1q0x",
    "CH": "1o0c",
    "CI": "1k0s1j0t1k0t",
    "CK": "0715",
    "CL": "0z1510161018101a101c101f111i121j",
    "CM": "1q0s1p0t1p0u1q0u",
    "CN": "2j092k092k0a2l0a2a0b2k0b2l0b2m0b2a0c2b0c2k0c2l0c2m0c2n0c2o0c290d2a0d2b0d2c0d2d0d2i0d2j0d2k0d2l0d2m0d2n0d290e2a0e2b0e2c0e2d0e2e0e2f0e2g0e2h0e2i0e2j0e2k0e2l0e2m0e280f290f2a0f2b0f2c0f2d0f2e0f2f0f2g0f2h0f2i0f2j0f2k0f290g2a0g2b0g2c0g2d0g2e0g2f0g2g0g2h0g2i0g2j0g2k0g2l0g2m0g2a0h2b0h2c0h2d0h2e0h2f0h2g0h2h0h2i0h2j0h2k0h2l0h2a0i2b0i2c0i2d0i2e0i2f0i2g0i2h0i2i0i2j0i2k0i2l0i2m0i2n0i2b0j2c0j2d0j2e0j2f0j2g0j2h0j2i0j2j0j2k0j2l0j2m0j2h0k2i0k2j0k2k0k2l0k2m0k2n0k2g0l2h0l2i0l2j0l2k0l2l0l2m0l2h0m2k0m",
    "CO": "0x0s0y0s0x0t0y0t0x0u0y0u0z0u0w0v0x0v0y0v0y0w0z0w",
    "CR": "0u0r",
    "CU": "0w0m0x0m0x0n",
    "CV": "1d0p",
    "CW": "0z0r",
    "CY": "1v0h",
    "CZ": "1q0a",
    "DE": "1o091p091p0a",
    "DJ": "1z0r",
    "DK": "1o08",
    "DM": "120p",
    "DO": "0z0o",
    "DZ": "1m0g1n0g1o0g1l0h1m0h1n0h1l0i1m0i1n0i1o0i1j0j1k0j1l0j1m0j1n0j1o0j1k0k1l0k1m0k1n0k1o0k1k0l1l0l1m0l1n0l1o0l1m0m1n0m1o0m1m0n1n0n",
    "EC": "0w0w0x0w",
    "EE": "1s06",
    "EG": "1t0j1u0j1v0j1u0k1v0k1w0k1t0l1u0l1v0l1w0l1u0m1v0m1w0m1x0m",
    "EH": "1h0l",
    "ER": "1x0p",
    "ES": "1j0d1k0d1k0e1l0e1j0f1k0f1l0f1k0g",
    "ET": "1y0q1z0q1x0r1y0r1x0s1y0s1z0s200s1x0t1y0t1z0t200t1y0u",
    "FI": "1r031s031t041r051s051t05",
    "FJ": "3613",
    "FK": "151i",
    "FM": "2z0s",
    "FO": "1j05",
    "FR": "1l0b1m0b1n0b1m0c1n0c1l0d",
    "GA": "1p0v1p0w1q0w",
    "GB": "1k071l081l09",
    "GD": "120r",
    "GE": "1y0d",
    "GG": "1k0b",
    "GH": "1l0r1l0s1l0t",
    "GL": "16001700180019001a001b001c001d001e001f001g00180119011a011b011c011d011e011f011g011a021b021c021d021e021f021g02180319031a031b031c031d0319041a041b0419051a051a06",
    "GM": "1g0q",
    "GN": "1h0r1i0r1j0s",
    "GQ": "1o0v",
    "GR": "1s0e1s0f",
    "GS": "1b1j",
    "GT": "0t0o0s0p",
    "GU": "2w0q",
    "GW": "1g0r",
    "GY": "120t120v",
    "HK": "2m0m",
    "HM": "261i",
    "HN": "0t0p0u0p",
    "HR": "1r0c1q0d",
    "HT": "0y0n",
    "HU": "1r0b",
    "ID": "2h0u2i0v2n0v2j0w2l0w2m0w2n0w2i0x2j0x2k0x2l0x2m0x2r0x2s0x2t0x2u0x2p0y2v0y2k0z2l0z2u0z",
    "IE": "1j09",
    "IL": "1w0i",
    "IM": "1k08",
    "IN": "280h290h290i280j290j2a0j280k290k2a0k2b0k2c0k2f0k280l290l2a0l2b0l2c0l280m290m2a0m2b0m2c0m2d0m2f0m290n2a0n2b0n2c0n290o2a0o2b0o2c0o290p2a0p2a0q2b0q2a0r",
    "IO": "280z",
    "IQ": "1z0g1y0h1z0h1z0i200i1z0j",
    "IR": "1z0f200g210g220g230g240g200h210h220h230h210i220i230i240i210j220j230j240j230k240k250k",
    "IS": "1h041i04",
    "IT": "1p0c1q0e1q0f",
    "JE": "1l0a",
    "JM": "0x0o",
    "JO": "1x0i",
    "JP": "2r0d2r0f2q0g2r0g2s0g2q0h2q0i",
    "KE": "1x0u1z0u1x0v1y0v1x0w1y0w1y0x",
    "KG": "280e",
    "KH": "2j0q2k0q",
    "KI": "030v",
    "KM": "1z11",
    "KN": "130o",
    "KP": "2n0e2o0e2n0f",
    "KR": "2o0g",
    "KW": "200j",
    "KY": "0v0n",
    "KZ": "25082309240925092609200a210a220a230a240a250a260a270a280a290a1z0b200b210b220b230b240b250b260b270b280b290b210c220c230c240c250c260c270c280c290c210d250d260d270d280d",
    "LA": "2i0n2j0o2j0p",
    "LB": "1w0h",
    "LC": "120q",
    "LI": "1o0b",
    "LK": "2b0t",
    "LR": "1i0t",
    "LS": "1u19",
    "LT": "1s08",
    "LU": "1o0a",
    "LV": "1s07",
    "LY": "1p0i1q0i1s0i1t0i1p0j1q0j1r0j1s0j1p0k1q0k1r0k1s0k1t0k1p0l1q0l1r0l1s0l1s0m1t0m1t0n",
    "MA": "1k0h1j0i1k0i1i0j1i0k1h0m",
    "MC": "1n0d",
    "MD": "1t0b",
    "ME": "1s0c",
    "MF": "100o",
    "MG": "21122013201421141z1520152016",
    "MH": "340t",
    "MK": "1t0e",
    "ML": "1k0m1l0m1k0n1l0n1k0o1l0o1m0o1j0p1k0p1l0p1m0p1i0q1j0q1k0q1j0r",
    "MM": "2g0k2f0l2g0m2f0n2g0n2g0o",
    "MN": "2c0a2e0a2b0b2c0b2d0b2e0b2f0b2g0b2h0b2i0b2j0b2c0c2d0c2e0c2f0c2g0c2h0c2i0c2j0c2e0d2f0d2g0d2h0d",
    "MO": "2l0m",
    "MP": "2w0p",
    "MR": "1j0k1i0l1j0l1i0m1j0m1g0n1h0n1i0n1j0n1h0o1i0o1j0o1h0p1i0p",
    "MS": "100p",
    "MT": "1q0g",
    "MU": "2414",
    "MV": "290u",
    "MW": "1w111x12",
    "MX": "0m0i0n0i0m0j0n0j0o0j0o0k0p0k0q0k0o0l0p0l0q0l0p0m0q0m0o0n0p0n0q0n0t0n0q0o0r0o0s0o",
    "MY": "2n0t2j0u2m0v",
    "MZ": "1x111y111w121y121w131x131w151w16",
    "NA": "1q141r141s141q151r151r161q171r17",
    "NC": "3215",
    "NE": "1p0m1q0m1o0n1p0n1q0n1n0o1o0o1p0o1q0o1n0p1o0p1p0p1m0q1o0q",
    "NF": "3218",
    "NG": "1n0q1p0q1q0q1n0r1o0r1p0r1n0s1o0s1p0s1n0t1o0t",
    "NI": "0u0q",
    "NL": "1n09",
    "NO": "1s021p041o051o06",
    "NP": "2d0k",
    "NR": "340w",
    "NU": "0414",
    "NZ": "321b2z1f2y1g",
    "OM": "240m230n230o",
    "PA": "0v0s",
    "PE": "0w0x0x0x0y0x0w0y0x0y0y0y0w0z0x0z0x100y100x110y110z110y120z120z13",
    "PF": "0b12",
    "PG": "2v0x2w0y2v0z2w0z",
    "PH": "2o0o2q0s",
    "PK": "280g270h270i280i250j260j270j260k270k270l",
    "PL": "1q091r091s0a",
    "PM": "150b",
    "PN": "0h16",
    "PR": "110o",
    "PS": "1w0j",
    "PT": "1j0e",
    "PW": "2t0s",
    "PY": "12151316141613171417",
    "QA": "210l",
    "RO": "1s0b1t0c",
    "RS": "1r0d",
    "RU": "210029002a002b001y012301250126012701280129012a012c012d011z02220223022402250226022702280229022a022b022c022d022e022f022g022h022i022j022k022l022m022n022o020d031t031u031v031y031z0320032103220323032403250326032703280329032a032b032c032d032e032f032g032h032i032j032k032l032m032n032o032p032q032r032s032t031u041w041x041y041z0420042104220423042404250426042704280429042a042b042c042d042e042f042g042h042i042j042k042l042m042n042o042p042q042r042s042t042u042v041u051v051w051x051y051z0520052105220523052405250526052705280529052a052b052c052d052e052f052g052h052i052j052k052l052m052n052o052p052q052r052s052t052u051u061v061w061x061y061z0620062106220623062406250626062706280629062a062b062c062d062e062f062g062h062i062j062k062l062m062n062o062p062q062t061t071u071v071w071x071y071z0720072107220723072407250726072707280729072a072b072c072d072e072f072g072h072i072j072k072l072m072s072t071v081w081x081y081z082008210822082308240826082708280829082a082b082c082d082e082f082g082h082i082j082k082l082m082t081u091v091w091x091y091z092009210922092709280929092a092b092c092d092e092f092g092h092i092l092m092n092o092p092t091w0a1x0a1y0a1z0a2a0a2b0a2d0a2f0a2g0a2h0a2i0a2j0a2m0a2n0a2o0a2p0a2q0a1x0b1y0b2n0b2o0b2p0b1x0c1y0c1z0c2p0c1z0d2o0d",
    "RW": "1v0w",
    "SA": "1y0i1x0j1y0j1x0k1y0k1z0k200k1x0l1y0l1z0l200l1y0m1z0m200m210m220m230m1y0n1z0n200n210n220n1z0o200o",
    "SB": "3110",
    "SC": "240y",
    "SD": "1u0n1v0n1w0n1u0o1v0o1w0o1x0o1t0p1u0p1v0p1w0p1t0q1u0q1v0q1w0q1x0q1t0r1u0r1v0r1w0r",
    "SE": "1q031q041r041p051p061q061p07",
    "SG": "2j0v",
    "SH": "1i11",
    "SI": "1q0c",
    "SK": "1r0a",
    "SL": "1i0s",
    "SM": "1p0d",
    "SN": "1g0p1h0q",
    "SO": "210r200u1z0v1z0w",
    "SR": "130u140u",
    "SS": "1u0s1v0s1w0s1u0t1v0t1w0t1w0u",
    "ST": "1o0w",
    "SV": "0t0q",
    "SX": "120m",
    "SY": "1x0g1y0g1x0h",
    "SZ": "1v17",
    "TC": "0z0m",
    "TD": "1r0m1r0n1s0n1r0o1s0o1t0o1q0p1r0p1s0p1r0q1s0q1q0r1r0r1s0r1r0s",
    "TF": "251h",
    "TG": "1m0s",
    "TH": "2h0n2h0o2i0o2h0p2i0p2i0q2h0r2i0t",
    "TJ": "260f270f",
    "TL": "2q10",
    "TM": "220e230e240e220f230f240f250g",
    "TN": "1o0h",
    "TO": "0215",
    "TR": "1v0e1w0e1x0e1y0e1u0f1v0f1w0f1x0f1y0f",
    "TT": "110r",
    "TW": "2n0l",
    "TZ": "1w0x1x0x1w0y1x0y1y0y1v0z1w0z1x0z1x101y10",
    "UA": "1t0a1u0a1v0a1u0b1v0b1w0b1u0c",
    "UG": "1w0v1w0w",
    "US": "0k020h030i030j030k030l030m030g040h040i040j040k040l040f050g050h050i050j050k050f060g060h060i060k060f070g070l070d080m0b0n0b0o0b0p0b0q0b0r0b0s0b0t0b0u0b0v0b0w0b0m0c0n0c0o0c0p0c0q0c0r0c0s0c0t0c0u0c0v0c0w0c0x0c120c0l0d0m0d0n0d0o0d0p0d0q0d0r0d0s0d0t0d0u0d0v0d0w0d0y0d0z0d100d0l0e0m0e0n0e0o0e0p0e0q0e0r0e0s0e0t0e0u0e0v0e0w0e0x0e0y0e0z0e100e0l0f0m0f0n0f0o0f0p0f0q0f0r0f0s0f0t0f0u0f0v0f0w0f0x0f0y0f0l0g0m0g0n0g0o0g0p0g0q0g0r0g0s0g0t0g0u0g0v0g0w0g0x0g0y0g0l0h0m0h0n0h0o0h0p0h0q0h0r0h0s0h0t0h0u0h0v0h0w0h0x0h0o0i0p0i0q0i0r0i0s0i0t0i0u0i0v0i0w0i0p0j0q0j0r0j0t0j0w0j0r0k0w0k",
    "UY": "141a151a",
    "UZ": "220d230d240d250e260e270e250f",
    "VA": "1p0e",
    "VC": "110p",
    "VE": "0y0r0z0s100s110s0z0t100t110t100u100v",
    "VG": "100n",
    "VI": "110n",
    "VN": "2i0m2j0m2j0r",
    "VU": "3313",
    "WF": "0112",
    "WS": "0211",
    "YE": "210o220o1z0p200p210p200q",
    "ZA": "1v161t171u171r181s181t181u181v181r191s191t191s1a1t1a1u1a",
    "ZM": "1v101w101t111u111v111t121u121v121t131u13",
    "ZW": "1v131u141v141w141u151v15"
  };
  const SVG = "http://www.w3.org/2000/svg";
  const stage = root.querySelector(".visit-map");
  const tip = root.querySelector(".visit-tip");
  const list = root.querySelector(".visit-top");
  const names = window.Intl && Intl.DisplayNames ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
  const paths = {}, points = [];
  let totals = null, few = new Set(), cities = [], circles = [], ring = null;

  // Hello in the languages browsers ask for.
  const HELLO = {
    af: "Hallo", ar: "مرحبا", az: "Salam", bg: "Здравейте", bn: "হ্যালো", bs: "Zdravo", ca: "Hola", cs: "Ahoj", da: "Hej",
    de: "Hallo", el: "Γεια σας", en: "Hello", es: "Hola", et: "Tere", fa: "سلام", fi: "Hei", fil: "Kumusta", fr: "Bonjour",
    he: "שלום", hi: "नमस्ते", hr: "Bok", hu: "Szia", hy: "Բարև", id: "Halo", is: "Halló", it: "Ciao", ja: "こんにちは",
    ka: "გამარჯობა", kk: "Сәлем", km: "សួស្តី", ko: "안녕하세요", lo: "ສະບາຍດີ", lt: "Sveiki", lv: "Sveiki", mn: "Сайн байна уу",
    ms: "Hai", my: "မင်္ဂလာပါ", ne: "नमस्ते", nl: "Hallo", no: "Hei", pl: "Cześć", pt: "Olá", ro: "Bună", ru: "Привет",
    si: "ආයුබෝවන්", sk: "Ahoj", sl: "Živjo", sr: "Здраво", sv: "Hej", ta: "வணக்கம்", th: "สวัสดี", tr: "Merhaba",
    uk: "Привіт", ur: "سلام", uz: "Salom", vi: "Xin chào", zh: "你好"
  };
  // Many people use an English browser, so then the place decides. Countries without one clear choice stay on English.
  const LOCAL = {
    ms: "MY BN", id: "ID", ja: "JP", ko: "KR", zh: "CN TW HK MO", th: "TH", vi: "VN", fil: "PH", km: "KH", lo: "LA", my: "MM",
    ne: "NP", bn: "BD", ar: "AE SA QA KW BH OM JO LB EG IQ SY YE LY TN DZ MA", fa: "IR", he: "IL", tr: "TR", el: "GR CY",
    de: "DE AT", fr: "FR MC", nl: "NL", es: "ES MX AR CO CL PE VE EC UY PY BO CR PA GT HN NI SV DO CU", pt: "PT BR", it: "IT SM",
    da: "DK", sv: "SE", no: "NO", fi: "FI", is: "IS", et: "EE", lv: "LV", lt: "LT", pl: "PL", cs: "CZ", sk: "SK", hu: "HU",
    ro: "RO MD", bg: "BG", hr: "HR", sr: "RS", sl: "SI", uk: "UA", ru: "RU", ka: "GE", hy: "AM", az: "AZ", kk: "KZ", uz: "UZ", mn: "MN"
  };

  function greet(you) {
    const note = root.querySelector(".visit-hello");
    if (!note || !you) return;
    const same = { nb: "no", nn: "no", tl: "fil", iw: "he", in: "id" };
    let language = (navigator.language || "en").toLowerCase().split("-")[0];
    language = same[language] || language;
    if (!HELLO[language] || language === "en") {
      language = Object.keys(LOCAL).find(function (l) { return LOCAL[l].split(" ").includes(you.country); }) || "en";
    }
    const hello = document.createElement("bdi"), city = document.createElement("strong");
    hello.lang = language;
    hello.textContent = HELLO[language];
    city.append(hello, ", " + you.city + "!");
    note.replaceChildren(city, you.lat === null ? "" : " The ring on the map is you, roughly.");
  }

  // The same projection as the dots (Natural Earth), so that cities land in the right place.
  function place(lat, lon) {
    const f = lat * Math.PI / 180, a = f * f, b = a * a;
    return [500 + 182.7896 * lon * Math.PI / 180 * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b))),
      239.7251 - 182.7896 * f * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b)))];
  }

  function name(code) {
    if (code === "T1") return "Tor network";
    try { return (names && names.of(code)) || code; } catch (e) { return code; }
  }

  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 " + WIDTH + " " + HEIGHT);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "World map. Darker countries and bigger circles mean more page views. The places with the most views are listed below it.");
  Object.keys(DOTS).forEach(function (code) {
    let d = "";
    for (let i = 0; i < DOTS[code].length; i += 4) {
      const column = parseInt(DOTS[code].slice(i, i + 2), 36), row = parseInt(DOTS[code].slice(i + 2, i + 4), 36);
      const x = +((column + (row % 2 ? 0.5 : 0)) * STEP + STEP / 2).toFixed(1);
      const y = +(row * STEP * 0.866 + STEP * 0.433).toFixed(1);
      d += "M" + x + " " + y + "h0";
      points.push([x, y, code]);
    }
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    svg.append(path);
    paths[code] = path;
  });
  stage.prepend(svg);

  const layer = document.createElementNS(SVG, "g");
  svg.append(layer);

  // Circles keep their size on screen, so they stay readable on a phone. Their area follows the views.
  function drawCities() {
    const width = svg.getBoundingClientRect().width;
    if (!width) return;
    const scale = WIDTH / width, most = cities.length ? cities[0].views : 1, largest = 7 + width / 110;
    circles.forEach(function (c) { c.node.setAttribute("r", (2.5 + (largest - 2.5) * Math.sqrt(c.city.views / most)) * scale); });
    if (ring) ring.setAttribute("r", 9 * scale);
  }

  // Two cities can share a name, so the region is added when a country has both.
  function cityName(city) {
    const twin = cities.some(function (c) { return c !== city && c.city === city.city && c.country === city.country; });
    return city.city + (twin && city.region ? ", " + city.region : "");
  }

  function label(code) {
    if (totals[code]) return totals[code].toLocaleString("en") + " views";
    return few.has(code) ? "Fewer than 5 views" : "No views yet";
  }

  function show(data) {
    const before = totals;
    totals = data.countries;
    few = new Set(data.few);
    const ranked = Object.keys(totals).sort(function (a, b) { return totals[b] - totals[a]; });
    if (!ranked.length && !few.size) { root.hidden = true; return; }
    const old = new Map(cities.map(function (c) { return [c.country + c.region + c.city, c.views]; }));
    cities = data.cities || [];
    // Views vary a lot between countries, so the steps are even on a log scale.
    const top = Math.log(Math.max(ranked.length ? totals[ranked[0]] : 0, 10) / 5);
    Object.keys(paths).forEach(function (code) {
      const level = totals[code] ? 2 + Math.min(2, Math.floor(Math.log(totals[code] / 5) / top * 3)) : few.has(code) ? 1 : 0;
      paths[code].setAttribute("class", "level-" + level);
      if (before && (totals[code] || 0) > (before[code] || 0)) {
        paths[code].classList.add("is-new");
        svg.insertBefore(paths[code], layer);
      }
    });
    circles = cities.filter(function (c) { return c.lat !== null && c.lon !== null; }).map(function (city) {
      const node = document.createElementNS(SVG, "circle"), at = place(city.lat, city.lon);
      node.setAttribute("cx", at[0].toFixed(1));
      node.setAttribute("cy", at[1].toFixed(1));
      if (before && city.views > (old.get(city.country + city.region + city.city) || 0)) node.setAttribute("class", "is-new");
      return { city: city, node: node, x: at[0], y: at[1] };
    });
    layer.replaceChildren(...circles.map(function (c) { return c.node; }));
    const you = data.you;
    greet(you);
    ring = null;
    if (you && you.lat !== null && you.lon !== null) {
      const at = place(you.lat, you.lon);
      ring = document.createElementNS(SVG, "circle");
      ring.setAttribute("class", "you");
      ring.setAttribute("cx", at[0].toFixed(1));
      ring.setAttribute("cy", at[1].toFixed(1));
      layer.append(ring);
    }
    root.classList.toggle("has-cities", circles.length > 0);

    const top5 = cities.length
      ? cities.slice(0, 5).map(function (c) { return [cityName(c) + (c.city === name(c.country) ? "" : ", " + name(c.country)), c.views]; })
      : ranked.slice(0, 5).map(function (code) { return [name(code), totals[code]]; });
    list.replaceChildren(...top5.map(function (row) {
      const item = document.createElement("li"), count = document.createElement("span");
      item.textContent = row[0] + " ";
      count.textContent = row[1].toLocaleString("en");
      item.append(count);
      return item;
    }));
    const since = data.since && new Date(data.since + "-01T00:00:00Z");
    const note = root.querySelector(".visit-since");
    if (note) note.textContent = since
      ? "Counted since " + since.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" }) + "." : "";
    root.hidden = false;
    drawCities();
  }

  function hideTip() { tip.hidden = true; }
  function point(event) {
    const box = svg.getBoundingClientRect(), scale = WIDTH / box.width;
    const x = (event.clientX - box.left) * scale, y = (event.clientY - box.top) * scale;
    // Cities first: close neighbours share one label.
    const near = circles.map(function (c) { return { c: c, d: Math.hypot(c.x - x, c.y - y) }; })
      .filter(function (n) { return n.d < Math.max(+n.c.node.getAttribute("r"), 10 * scale); })
      .sort(function (a, b) { return b.c.city.views - a.c.city.views; });
    if (near.length) {
      const lines = near.slice(0, 5).map(function (n) {
        return cityName(n.c.city) + ": " + n.c.city.views.toLocaleString("en") + " views";
      });
      if (near.length > 5) lines.push("and " + (near.length - 5) + " more nearby");
      return showTip(lines.join("\n"), near[0].c.x / scale, near[0].c.y / scale, box.width);
    }
    let best = null, distance = Math.max(STEP, 14 * scale);
    points.forEach(function (p) {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < distance && p[2] !== "-") { distance = d; best = p; }
    });
    if (!best) return hideTip();
    showTip(name(best[2]) + ": " + label(best[2]).replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }),
      best[0] / scale, best[1] / scale, box.width);
  }
  function showTip(text, x, y, width) {
    tip.textContent = text;
    tip.hidden = false;
    const half = tip.offsetWidth / 2;
    tip.style.left = Math.min(Math.max(x, half), width - half) + "px";
    tip.style.top = y + "px";
  }
  svg.addEventListener("pointermove", point);
  svg.addEventListener("pointerdown", point);
  stage.addEventListener("pointerleave", hideTip);

  if (window.ResizeObserver) new ResizeObserver(drawCities).observe(stage);

  // The section holds its space while the numbers load, and goes away if there are none to show.
  function load() {
    if (document.hidden) return;
    fetch(root.dataset.endpoint)
      .then(function (response) { if (!response.ok) throw new Error(response.status); return response.json(); })
      .then(show)
      .catch(function () { if (!totals) root.hidden = true; });
  }
  load();
  setInterval(load, 65000);
  document.addEventListener("visibilitychange", load);
})();
