import { gsap } from 'gsap';

/**
 * work.js — 首页作品画廊：数据源 + 循环卡片堆叠交互引擎
 * 仅由 index.html 加载，且必须在 site-header.js / page-transition.js / locale.js 之前。
 *
 * 依赖的 DOM 契约（缺任一元素会静默失效或抛错）：
 *   #work-stack          卡片堆叠容器，脚本往里 append <article class="work-card">
 *   #work-index-items    右侧项目索引容器，脚本往里 append <button class="work-index-item">
 *   #work-role / #work-date / #work-awards / #work-number   左侧信息栏四个填充点
 *   #work-visit          “View project” 按钮，setActive() 时重绑 onclick
 *   #work-focus / #work-detail   两级浮层，HTML 里初始带 hidden 属性
 *
 * 布局分工：桌面端与手机端（<=760）使用同一环形堆叠；
 *           761–850px 平板保持原生滚动，由 updateMobile() 同步高亮。
 * 详细架构说明见仓库根目录 AGENTS.md 第 7 节。
 */
if ('scrollRestoration' in history) history.scrollRestoration='manual';
// ── 数据源：19 个项目，每行 7 字段 [name, type, date, description, role, awards, remoteImageFile]。
// 注意第 8 行 "BY ’KIN" 用双引号（名字含弯引号）。role/awards 内的 <br> 会被拆成多个文本节点，
// 因此 locale.js 里要按 <br> 分段建词条。
const projects=[
 ['FROMANOTHER','Agency & Studio','April 2026','A fresh website for the creative agency fromanother, founded by two artists I’ve long admired, Vicki and Robin.','Design Direction<br>Website Design','Awwwards Site of the Day<br>Awwwards Site of the Month Nominee<br>CSS Design Awards Website of the Day<br>FWA of the Day','JK0FqSLxHpj1w22TtNIaAQwr2uc.jpg'],
 ['IVENTIONS','Promotional','October 2025','Teamed up with the Serious Business agency to build a new website for Iventions, an event agency based in Barcelona.','Serious Business<br>Website Design','Awwwards Site of the Day<br>Awwwards Site of the Month Nominee<br>CSSDA Website of the Day','75mCZ5SdSy2FaX0ameAhFh9ynE.jpg'],
 ['WON J. YOU STUDIOS','Personal Brand','September 2025','A website for Won J. You, a veteran designer and professor focused on training the next generation through coaching, education, and mentorship.','Design Direction<br>Design Lead','Webby Nominee<br>Awwwards Site of the Day<br>FWA of the Day<br>CSSDA Website of the Day','OUq4sSIJXVqet1DGXpjpnXuC1qc.jpg'],
 ['MIUX STUDIO','Agency & Studio','June 2025','Translated Thai-born founder Nara’s vision for her young UX studio into a digital experience.','Design Direction<br>Design Lead','Awwwards Site of the Day<br>FWA of the Day<br>CSSDA Website of the Day<br>Behance UI Gallery','QqqJqinqeONnjCz1ncYlYpFRbs.jpg'],
 ['MARK WOODLAND','Personal Brand','October 2025','Working with the talented team at Uncommon Studio to reshape entrepreneur Mark Woodland’s digital presence.','Uncommon Studio<br>Interaction','FWA of the Day<br>CSSDA Website of the Day<br>Behance UI Gallery','kyZpWmBOPtk7QyAeSE9QB3HmS2I.jpg'],
 ['EISLAB','Food & Beverage','February 2025','A colorful new digital identity for a German ice cream brand.','Art Direction<br>Design Direction','Awwwards Site of the Day<br>FWA of the Day<br>CSSDA Website of the Day','BsJb1GV0DDjj2B5ELG33XfWmQ.jpg'],
 ['MAT VOYCE','Portfolio','January 2025','A new home for the moving work of type designer Mat Voyce.','Uncommon Studio<br>Design Direction','Awwwards Site of the Day<br>FWA of the Day<br>Good Design Award','bovi8JsQWnROEtE0WYyYwqPkiE.jpg'],
 ["BY ’KIN",'Agency & Studio','November 2024','A playful digital experience for an interior and brand studio.','Art Director<br>Website Design','Awwwards Site of the Day<br>FWA of the Day<br>Behance UI Gallery','G6KRK08IYPVsspZ3za8etsb60.jpg'],
 ['SERIOUS BUSINESS','Agency & Studio','August 2024','A delicious digital expression of Serious Business’s new brand.','Serious Business<br>Website Design','Awwwards Site of the Day<br>FWA of the Day<br>CSSDA Website of the Day','ZMZlhfAKVDPaWVzDIpnuU6HVRO4.jpg'],
 ['DEFIANT','Venture Capital','January 2025','A clean, confident identity that stands apart from traditional venture capital.','Art Director<br>Website Design','CSSDA Website of the Day<br>Behance UI Gallery','JXol5lZzzYBnMZSEp2JZHIhuuI.jpg'],
 ['UNCOMMON STUDIO','Agency & Studio','July 2026','A bespoke digital experience for a Melbourne-based studio.','Design Direction<br>Website Design','Awwwards Site of the Day<br>FWA of the Day','e4NzJl004YbfnXuKnhQEuGgUPU.png'],
 ['ASCON SYSTEMS','Corporate','August 2023','A distinctive website for ASCon that stays clean and professional.','Serious Business<br>Website Design','Awwwards Site of the Day<br>CSSDA Website of the Day','Ce5CMDqNJqwWN1TC3B0xbsBq47M.jpg'],
 ['MATHIJS HANENKAMP','Photography','February 2023','A portfolio that brings a photographer’s vision and personality into pixels.','Art Director<br>Website Design','FWA Site of the Day<br>CSSDA Website of the Day','AHnUuCwiIe3u0k9N4az6316yTbU.jpg'],
 ['RLY NETWORK','Blockchain','October 2022','A bold digital ecosystem for the RLY network.','Serious Business<br>Website Design','Webby Nominee<br>Awwwards Site of the Day','FZyOyyrz0ZctFkAK2kROsql2w1A.jpg'],
 ['HUYML VOL.1','Portfolio','August 2022','An experimental portfolio with expressive typography and interaction.','Art Director<br>Website Design','Awwwards Site of the Day<br>FWA of the Day','Dr7ftrDUeUTFQY2afrDoalR8A.jpg'],
 ['BISON STUDIO','Agency & Studio','February 2022','An expressive presence for a creative studio.','Art Director<br>Website Design','CSSDA Website of the Day<br>Behance UI Gallery','FP8bs8WqEOFTFST8L2YGqot9idA.jpg'],
 ['EST POPULO','Agency & Studio','February 2022','A bold experience balancing Scandinavian aesthetics and editorial typography.','District2 Studio<br>Website Design','Behance UI Gallery','F33bHKrCMVcgpBMdUPAEP579M.jpg'],
 ['DISTRICT2 STUDIO','Agency & Studio','September 2019','The first creative studio website in the collection.','District2<br>Website Design','Awwwards Site of the Day<br>CSSDA Website of the Day','FoYPkj63CnTXaljvLBaCO9gL9dE.jpg'],
 ['DAFI TROPICDANE','Furniture','May 2019','A minimal Scandinavian-inspired furniture experience.','District2<br>Website Design','Behance UI Gallery','PbGu32LciyVQZHUuKJCNLLV2qZc.jpg']
// 派生实际使用的对象：image 指向本地 assets/work/NN.ext（NN=数组序号+1，补零两位），
// remote 是 framerusercontent 兜底地址。调整项目顺序时必须同步重命名本地图片文件。
].map(([name,type,date,description,role,awards,image],i)=>({name,type,date,description,role,awards,image:`assets/work/${String(i+1).padStart(2,'0')}.${image.split('.').pop()}`,remote:`https://framerusercontent.com/images/${image}?width=1138`,number:i+1}));
const updatedCover = (path, version = '20261201a') => `assets/work/${path}/cover.webp?v=${version}`;
// 小鹿网球作品集，按原文件编号展示。
const xiaoluCover = updatedCover('xiaolu-tennis', '9ecfbb075804');
Object.assign(projects[0], {
  name:'XIAOLU TENNIS', type:'IP Design', date:'2026',
  description:'小鹿网球 IP 形象设计，包含角色设定、插画、海报、表情和周边应用。',
  role:'', awards:'', image:xiaoluCover,
  remote:xiaoluCover,
  gallery:Array.from({length:28},(_,i)=>i+1)
    .filter(number=>number!==7)
    .map(number=>number===24 ? 'assets/work/xiaolu-tennis/24-replacement-v2.webp' : `assets/work/xiaolu-tennis/${String(number).padStart(2,'0')}.webp`),
  theme:'white'
});
// 警务通项目：原始图片按编号展示。
Object.assign(projects[1], {
  name:'JINGWUTONG APP', type:'Mobile App', date:'',
  description:'A mobile app design for police services, bringing information and workflows together in a clear interface.',
  role:'', awards:'', image:'assets/work/jingwutong/cover-card-fit.png', remote:'assets/work/jingwutong/cover-card-fit.png', jingwutong:true, theme:'white'
});
// Source: 佳进陈, ZCOOL — the media are presented as a referenced project.
Object.assign(projects[6], {
  name:'LOW-ALTITUDE DIGITAL TWIN', type:'Digital Twin', date:'2026',
  description:'A digital twin platform that brings low-altitude airspace, flight missions and drone operations together in one visual overview.',
  role:'', awards:'',
  image:'assets/work/urban-air/cover-aerial-night.webp',
  remote:'assets/work/urban-air/cover-aerial-night.webp',
  urbanAir:true, theme:'black'
});
// The reference sequence places DEFIANT directly after MAT VOYCE.
// ⚠️ 顺序重排：以下两个 splice 用的是硬编码下标，增删项目后必须重新核对。
const [defiant]=projects.splice(9,1);projects.splice(7,0,defiant);
// The reference closes the loop through DAFI and then DISTRICT2 before 01.
const [district2,dafi]=projects.splice(17,2);
const smartCityCover = updatedCover('smart-city-vision', 'f1982482806a');
Object.assign(dafi, {
  name:'SMART CITY VISION', type:'Data Visualization', date:'',
  description:'A city IoT visualization dashboard for traffic management, urban operations, public safety, smart parks and retail.',
  role:'', awards:'',
  image:smartCityCover,
  remote:smartCityCover,
  gallery:['intro.webp', ...Array.from({length:11},(_,i)=>`${String(i+1).padStart(2,'0')}.webp`)]
    .map(file=>`assets/work/smart-city-vision/${file}`),
  theme:'black'
});
projects.push(dafi,district2);
// Add the IP project after the historical reordering to preserve existing image mappings.
projects.push({
  name:'NEON HOUND', type:'Character IP', date:'2026',
  description:'A cyberpunk mechanical hound explored through character design, diverse perspectives and future-world scenes.',
  role:'', awards:'', image:'assets/work/neon-hound/cover-white.webp',
  remote:'assets/work/neon-hound/cover-white.webp', neonHound:true, theme:'black'
});
const kunlunCover = updatedCover('kunlun', 'b7bc116e5cb5');
projects.push({
  name:'KUNLUN', type:'Product Design', date:'2022',
  description:'A smart-city visual intelligence platform and its product design system.',
  role:'', awards:'', image:kunlunCover,
  remote:kunlunCover,
  gallery:[2,1,...Array.from({length:20},(_,i)=>i+3)].map(i=>`assets/work/kunlun/${String(i).padStart(2,'0')}.webp`),
  theme:'black'
});
projects.push({
  name:'ISLE 海屿', type:'Brand Identity', date:'',
  description:'ISLE 海屿烘焙品牌视觉设计，涵盖品牌标识、插画、包装、海报与门店应用。',
  role:'', awards:'', image:updatedCover('isle'), remote:updatedCover('isle'),
  gallery:Array.from({length:22},(_,i)=>`assets/work/isle/${String(i+1).padStart(2,'0')}.${[20,21].includes(i+1)?'gif':'webp'}`), theme:'white'
}, {
  name:'YOUNG READING', type:'Product Design', date:'2024',
  description:'年轻阅读产品设计，展示产品理念、视觉规范与移动端界面。',
  role:'', awards:'', image:updatedCover('young-reading/revised'), remote:updatedCover('young-reading/revised'),
  gallery:Array.from({length:19},(_,i)=>`assets/work/young-reading/revised/${String(i+4).padStart(2,'0')}.webp`), theme:'white'
});
projects.push({
  name:'POP VISUAL STORIES', type:'Illustration & Brand Design', date:'',
  description:'A pop-art visual portfolio featuring illustration, brand identities, posters and campaign applications.',
  role:'', awards:'', image:updatedCover('pop-visual'), remote:updatedCover('pop-visual'),
  gallery:Array.from({length:9},(_,i)=>`assets/work/pop-visual/${String(i+1).padStart(2,'0')}${[0,2,4,6].includes(i)?'-fixed':''}.webp`), theme:'black'
});
const visibleProjects = new Set(['XIAOLU TENNIS', 'JINGWUTONG APP', 'LOW-ALTITUDE DIGITAL TWIN', 'SMART CITY VISION', 'NEON HOUND', 'KUNLUN', 'ISLE 海屿', 'YOUNG READING', 'POP VISUAL STORIES']);
for (let i = projects.length - 1; i >= 0; i--) {
  if (!visibleProjects.has(projects[i].name)) projects.splice(i, 1);
}
const eternAICover = 'assets/work/etern-ai/cover.webp?v=3446cfec04a3';
const eternAIAsset = file => `assets/work/etern-ai/${file}?v=b388997406ef`;
projects.push({
  name: 'Etern AI',
  type: 'Visual Identity',
  date: '',
  description: 'A visual identity system for Etern AI, covering the logo, color, typography, brand character and digital applications.',
  role: '',
  awards: '',
  image: eternAICover,
  remote: eternAICover,
  openingVideo: eternAIAsset('demo.mp4'),
  gallery: Array.from({length: 32}, (_, i) =>
    eternAIAsset(String(i + 1).padStart(2, '0') + '.webp')),
  theme: 'white'
});
// Display order is independent of project insertion order and gallery numbering.
// Tone first, then related disciplines, then stable editorial rank.
const presentation = {
  'Etern AI': [0, 0, 0], 'YOUNG READING': [0, 1, 0],
  'ISLE 海屿': [0, 0, 1], 'NEON HOUND': [0, 2, 0],
  'XIAOLU TENNIS': [1, 2, 0], 'POP VISUAL STORIES': [1, 3, 0],
  'KUNLUN': [2, 0, 0], 'SMART CITY VISION': [2, 0, 1],
  'JINGWUTONG APP': [2, 1, 0], 'LOW-ALTITUDE DIGITAL TWIN': [2, 2, 0]
};
const displayOrder = project => project.displayOrder ?? presentation[project.name]
  ?? [project.theme === 'black' ? 2 : 0, 4, 0];
projects.sort((a, b) => {
  const left = displayOrder(a), right = displayOrder(b);
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2]
    || a.name.localeCompare(b.name);
});
projects.forEach((p,i)=>p.number=i+1);

// Approved bilingual project copy from “Portfolio-2｜Work作品资料补充表”.
const escapeProjectText = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[char]));
const projectPair = (english, chinese) =>
  `<span class="project-language-pair project-language-en">${escapeProjectText(english)}</span><span class="project-language-pair project-language-zh">${escapeProjectText(chinese)}</span>`;
const sheetProjectCopy = {
  "Etern AI": {
    "typeEn": "Visual Identity Design",
    "typeZh": "品牌视觉识别",
    "yearEn": "November 2023",
    "yearZh": "2023年11月",
    "aboutEn": "Etern AI’s visual identity is built around three brand ideas: Intelligence, Evolution and Connection. The project establishes a cohesive expression for an AI-focused technology brand, spanning the logo, color and typography guidelines, supporting graphics, brand IP and digital applications. Together, these elements create a recognizable, professional identity with room to evolve across different touchpoints.",
    "aboutZh": "Etern AI 品牌视觉识别设计以 Intelligence、Evolution、Connection 三大理念为核心，围绕人工智能品牌的科技属性与持续进化愿景，建立完整、统一的视觉表达。项目涵盖品牌标识、色彩与字体规范、辅助图形、IP 形象及数字化应用，形成兼具辨识度、专业感与延展性的品牌视觉体系。",
    "highlightsEn": "Geometric line-based branding, a black-white-blue palette and cohesive VIS guidelines create a distinctive, extensible tech identity.",
    "highlightsZh": "以几何线性标识、黑白蓝色彩与统一 VIS 规范，构建兼具科技感和延展性的品牌视觉体系。",
    "roleEn": "End-to-end Design",
    "roleZh": "全案设计"
  },
  "ISLE 海屿": {
    "typeEn": "Brand Identity Design",
    "typeZh": "品牌视觉识别",
    "yearEn": "March 2025",
    "yearZh": "2025年3月",
    "aboutEn": "ISLE is a visual identity project for a bakery brand, designed to communicate its character through a consistent and memorable visual language. Starting with the brand mark and supporting graphics, the system brings original illustrations into product packaging, campaign posters and in-store applications, creating a connected brand experience across products, communications and physical spaces.",
    "aboutZh": "ISLE 海屿是一个围绕烘焙品牌展开的视觉识别设计项目，旨在通过统一的视觉语言传递品牌气质，并建立鲜明的品牌记忆。设计从品牌标识与辅助图形出发，将原创插画融入产品包装、宣传海报及门店应用，让品牌形象在产品展示、传播物料与线下场景中保持连贯。",
    "highlightsEn": "A recognizable brand mark and original illustrations extend a cohesive visual language across packaging, posters and in-store applications.",
    "highlightsZh": "以品牌标识和原创插画为核心，将统一视觉延展至产品包装、宣传海报与门店场景。",
    "roleEn": "End-to-end Design",
    "roleZh": "全案设计"
  },
  "YOUNG READING": {
    "typeEn": "Digital Reading Product Design",
    "typeZh": "数字阅读产品设计",
    "yearEn": "August 2020",
    "yearZh": "2020年8月",
    "aboutEn": "Young Reading is a digital reading product designed for young audiences. It explores clearer, more approachable ways to present reading content across mobile contexts. The design focuses on visual style, information hierarchy and the coordination of interface components. A consistent interface language brings reading content together while balancing a youthful feel, readability and usability.",
    "aboutZh": "Young Reading 是面向年轻用户的数字阅读产品设计项目，围绕阅读内容的呈现方式与移动端使用场景，探索更清晰、友好的产品体验。设计关注视觉风格、页面信息层级与界面组件之间的协调，通过统一的界面语言组织阅读相关内容，使产品表达兼顾年轻化气质、内容可读性与使用体验。",
    "highlightsEn": "A youthful visual language, clear information hierarchy and consistent mobile components create an approachable digital reading experience.",
    "highlightsZh": "以年轻化视觉语言、清晰的信息层级和一致的移动端组件，打造友好流畅的数字阅读体验。",
    "roleEn": "Visual & Interaction Design",
    "roleZh": "视觉设计、交互设计"
  },
  "NEON HOUND": {
    "typeEn": "Character IP Design",
    "typeZh": "角色 IP 设计",
    "yearEn": "April 2025",
    "yearZh": "2025年4月",
    "aboutEn": "Neon Hound is an original mechanical-dog IP set in a cyberpunk-inspired future world, exploring the relationship between mechanical construction and character personality. The design develops the character’s overall form, structural details and material expression, with multi-angle views and futuristic scenes extending the concept into a distinctive, technology-driven visual identity.",
    "aboutZh": "Neon Hound 是一个以赛博朋克未来世界为背景的原创机械犬 IP 设计项目，探索机械结构与角色个性之间的结合。设计围绕角色整体造型、结构细节与材质表现展开，并通过多角度展示及未来场景延展角色设定，塑造具有鲜明轮廓、科技气质与视觉辨识度的机械角色。",
    "highlightsEn": "Mechanical structures, canine features, detailed materials and multi-angle views shape a cyberpunk-inspired mechanical hound IP.",
    "highlightsZh": "融合机械结构与犬类特征，通过多视角造型、材质细节及未来场景塑造赛博风格机械犬 IP。",
    "roleEn": "Visual Design",
    "roleZh": "视觉设计"
  },
  "XIAOLU TENNIS": {
    "typeEn": "Sports-themed IP Design",
    "typeZh": "运动主题 IP 设计",
    "yearEn": "February 2026",
    "yearZh": "2026年2月",
    "aboutEn": "Xiaolu Tennis is an original deer IP inspired by the sport of tennis, combining a friendly character identity with a clear sporting theme. Built around the deer character, the project uses themed illustrations, poses and expressions to develop its personality, then extends the IP into posters and merchandise visuals for a broader visual presence.",
    "aboutZh": "Xiaolu Tennis 是围绕网球运动展开的小鹿原创 IP 设计项目，将运动主题与角色形象相结合，建立具有亲和力和辨识度的角色表达。项目以小鹿角色设定为基础，通过不同主题插画、动作与表情丰富角色个性，并延展至海报及周边视觉应用，形成较完整的 IP 内容与视觉呈现。",
    "highlightsEn": "Tennis-inspired character design, themed illustrations, expressive stickers and merchandise build a versatile deer IP.",
    "highlightsZh": "将网球运动元素融入小鹿角色设计，并通过主题插画、表情及周边应用丰富 IP 表达。",
    "roleEn": "Illustration Design",
    "roleZh": "插画设计"
  },
  "POP VISUAL STORIES": {
    "typeEn": "Illustration & Brand Visual Design",
    "typeZh": "插画与品牌视觉设计",
    "yearEn": "December 2020",
    "yearZh": "2020年12月",
    "aboutEn": "POP VISUAL STORIES is a collection of illustration and brand-design work guided by pop art. Through vivid colors, expressive graphics and dynamic compositions, the project explores a range of visual expressions, bringing the pop-art language into illustration, layout and brand communication to create a bold and recognizable visual narrative.",
    "aboutZh": "POP VISUAL STORIES 是以波普艺术为主要视觉方向的插画与品牌设计作品合集，通过鲜明的色彩、图形和构图探索多样化的视觉表达。项目强调画面的表现力与视觉节奏，将波普风格融入插画创作、版式设计及品牌传播物料，形成具有冲击力、辨识度与艺术个性的视觉叙事。",
    "highlightsEn": "Pop-art colors, bold graphics and expressive compositions create a striking visual language for illustration and brand communication.",
    "highlightsZh": "运用波普艺术的高对比色彩、鲜明图形与大胆构图，形成具有视觉冲击力的插画与品牌表达。",
    "roleEn": "Illustration Design",
    "roleZh": "插画设计"
  },
  "KUNLUN": {
    "typeEn": "Smart City Product Design",
    "typeZh": "智慧城市产品设计",
    "yearEn": "November 2022",
    "yearZh": "2022年11月",
    "aboutEn": "KUNLUN is a product design project for smart-city scenarios, focused on organizing complex business information and presenting it through clear visual structures. The design addresses information architecture, data presentation and interface guidelines, using visualization components and a consistent visual language to improve information clarity and the overall product experience.",
    "aboutZh": "KUNLUN 是面向智慧城市场景的产品设计项目，重点探索复杂业务信息的组织方式与可视化呈现。设计围绕信息架构、数据展示及界面规范展开，将多层级内容转化为更清晰的页面结构，并通过可视化组件与统一的视觉语言，提升产品在智慧城市场景中的信息识别与整体使用体验。",
    "highlightsEn": "Structured information, data-visualization components and consistent UI guidelines clarify complex smart-city content.",
    "highlightsZh": "通过信息分层、数据可视化组件与统一界面规范，提升智慧城市场景下复杂信息的呈现效率。",
    "roleEn": "Visual & Interaction Design",
    "roleZh": "视觉设计、交互设计"
  },
  "SMART CITY VISION": {
    "typeEn": "Urban Data Visualization",
    "typeZh": "城市数据可视化",
    "yearEn": "April 2022",
    "yearZh": "2022年4月",
    "aboutEn": "Smart City Vision is a data-visualization platform for urban IoT scenarios, bringing together information from multiple areas of city operations. Covering traffic, city operations, public safety, smart parks and retail, the platform uses dashboards, charts and structured information hierarchy to present diverse business data within a cohesive visual system.",
    "aboutZh": "Smart City Vision 是面向城市物联网场景的数据可视化平台设计项目，聚焦多领域城市信息的集中呈现与整体态势表达。平台覆盖交通、城市运营、公共安全、智慧园区及零售等场景，通过数据面板、图表与信息层级组织多维内容，让不同业务信息能够在统一的视觉体系中清晰呈现。",
    "highlightsEn": "Integrated data across traffic, city operations and public safety is presented through consistent charts and clear information hierarchy.",
    "highlightsZh": "整合交通、城市运营、公共安全等多领域数据，以统一图表与信息层级呈现城市运行态势。",
    "roleEn": "Visual & Interaction Design",
    "roleZh": "视觉设计、交互设计"
  },
  "JINGWUTONG APP": {
    "typeEn": "Police Mobile App Design",
    "typeZh": "警务移动应用设计",
    "yearEn": "February 2023",
    "yearZh": "2023年2月",
    "aboutEn": "Jingwutong APP is a mobile application design for police-service scenarios, bringing business information and mobile workflows into a coherent product experience. The design focuses on mobile information architecture, page hierarchy and task flows, supported by consistent interface styling and interaction feedback to make information easier to find and operations more intuitive.",
    "aboutZh": "Jingwutong APP 是面向警务服务场景的移动应用设计项目，围绕警务业务信息与移动端工作流程，梳理产品内容及操作体验。设计从移动端信息架构、页面层级与任务操作路径入手，结合统一的界面样式和交互反馈，让业务信息更易查找、操作流程更直观，提升整体应用体验。",
    "highlightsEn": "A task-focused mobile information architecture and consistent interface standards make police-service workflows clearer and easier to use.",
    "highlightsZh": "围绕警务业务梳理移动端信息架构与操作路径，以统一界面规范提升应用的清晰度与易用性。",
    "roleEn": "Visual & Interaction Design",
    "roleZh": "视觉设计、交互设计"
  },
  "LOW-ALTITUDE DIGITAL TWIN": {
    "typeEn": "Low-altitude Digital Twin",
    "typeZh": "低空经济数字孪生",
    "yearEn": "February 2026",
    "yearZh": "2026年2月",
    "aboutEn": "LOW-ALTITUDE DIGITAL TWIN is a digital-twin platform design for low-altitude economy scenarios, visualizing airspace status, flight missions and drone operations. By combining maps, data panels and dynamic scenes, the design brings multiple dimensions of operational information into a unified digital view, making low-altitude activity and related mission information easier to understand.",
    "aboutZh": "LOW-ALTITUDE DIGITAL TWIN 是面向低空经济场景的数字孪生平台设计项目，围绕低空空域态势、飞行任务与无人机运行信息展开可视化表达。设计结合地图、数据面板及动态场景，将多维运行信息整合到统一的数字化视图中，帮助用户直观理解低空运行状态与相关任务信息。",
    "highlightsEn": "Maps, data panels and dynamic scenes bring airspace, flight missions and drone operations together in an intuitive digital-twin view.",
    "highlightsZh": "结合地图、数据面板与动态场景，将低空空域、飞行任务及无人机运行信息整合为直观的数字孪生视图。",
    "roleEn": "Visual & Interaction Design",
    "roleZh": "视觉设计、交互设计"
  }
};
projects.forEach(project => {
  const copy = sheetProjectCopy[project.name];
  if (!copy) return;
  Object.assign(project, copy, { description: copy.aboutEn, type: copy.typeEn, date: copy.yearEn, role: copy.roleEn });
});

// 右侧索引卡片的配色 chips，12 组，按 i % 12 循环取用。
const palettes=[['#090f25','#f5f1db','#075ad8'],['#14151e','#d9d7ed','#8a72e9'],['#c83e35','#e3ddd3','#ffac51'],['#332c25','#efe5d4','#90a2a6'],['#251e22','#e5b59b','#dc6058'],['#d453cc','#f4e2f3','#7e319d'],['#d9d5d3','#4a3b53','#ec9d48'],['#4236ce','#f1f1ee','#111'],['#e5c2b0','#24201e','#cf4660'],['#ef6b83','#10264e','#e8dbca'],['#071b5c','#d45c7c','#f0a760'],['#b9c7bf','#26201d','#bb5248']];
// ── DOM 引用与运行时状态 ──
const stack=document.getElementById('work-stack'),list=document.getElementById('work-index-items'),info={role:document.getElementById('work-role'),date:document.getElementById('work-date'),about:document.getElementById('work-about'),number:document.getElementById('work-number')};
const cards=[],items=[];let active=-1,focused=-1;
// count 是真实项目数；index.html 里的分母是硬编码的，增删项目要两处同步。
const count=projects.length,phoneLooping=()=>innerWidth<=760,looping=()=>innerWidth>850||phoneLooping();
const clamp=gsap.utils.clamp;
const wrap=n=>((n%count)+count)%count;
// 环形最短距离（带符号）：决定卡片往哪个方向偏移，并处理首尾回绕。
// Keep the shortest distance through the circular stack, including the wraparound.
const distance=(i,p)=>wrap(i-p+count/2)-count/2;
let position=0,targetPosition=0,framePending=false,snapTimer;
let previousPosition=0,motionVelocity=0,motionBend=0;
let quickSwitch=false,sfxContext,sfxNoise,lastTurnSound=0,clickSounds=0,turnSounds=0;
// Work effects are intentionally independent of the header's ambient-music switch.
// The browser may defer audio until a trusted interaction; never block navigation for it.
function withSound(play){
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext)return;
  try{
    if(!sfxContext||sfxContext.state==='closed'){
      sfxContext=new AudioContext();
      sfxNoise=sfxContext.createBuffer(1,Math.ceil(sfxContext.sampleRate*.22),sfxContext.sampleRate);
      const data=sfxNoise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    const context=sfxContext;
    if(context.state==='running')play(context);
    else context.resume().then(()=>{if(context.state==='running')play(context)}).catch(()=>{});
  }catch{
    // Audio output can be unavailable or blocked without affecting navigation.
  }
}
function playClickSound(){withSound(context=>{
  const now=context.currentTime,osc=context.createOscillator(),gain=context.createGain();
  osc.type='triangle';osc.frequency.setValueAtTime(760,now);osc.frequency.exponentialRampToValueAtTime(390,now+.09);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.035,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+.12);
  osc.connect(gain).connect(context.destination);osc.start(now);osc.stop(now+.13);clickSounds++;
})}
function playPageTurnSound(){
  const now=performance.now();if(now-lastTurnSound<95)return;lastTurnSound=now;
  withSound(context=>{
    const start=context.currentTime,source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    source.buffer=sfxNoise;filter.type='bandpass';filter.Q.value=.7;
    filter.frequency.setValueAtTime(900,start);filter.frequency.exponentialRampToValueAtTime(2800,start+.15);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.045,start+.025);gain.gain.exponentialRampToValueAtTime(.0001,start+.19);
    source.connect(filter).connect(gain).connect(context.destination);source.start(start);source.stop(start+.2);turnSounds++;
  });
}
window.__portfolioWorkSfxState=()=>({clicks:clickSounds,turns:turnSounds,state:sfxContext?.state||'idle'});
window.addEventListener('pagehide',()=>{sfxContext?.close().catch(()=>{});sfxContext=null;sfxNoise=null});
document.addEventListener('click',event=>{
  if(event.isTrusted&&event.target.closest('.work-paper-hotspot,.work-paper-hotspot-neighbor,.work-card button,.work-index-item,#work-visit,#work-focus button,#work-detail button'))playClickSound();
},true);
// ── 构建卡片堆叠：每个项目一个 <article class="work-card">，内含按钮与封面图。
// 图片先加载本地 assets/work/，onerror 时回退远程；前 3 张 eager，其余 lazy。
projects.forEach((project,i)=>{const article=document.createElement('article');article.className='work-card'+(project.urbanAir?' work-card-urban-air':'');
  if (project.neonHound) article.classList.add('work-card-neon-hound');
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`Preview or switch to ${project.name}`);const img=new Image();img.src=project.image;img.onerror=()=>{if(img.src!==project.remote)img.src=project.remote};img.alt=project.name+' project cover';img.loading=i<3?'eager':'lazy';button.append(img);button.addEventListener('click',()=>{if(focused>=0)return;if(looping()&&i!==wrap(Math.round(position)))quickSwitchTo(i);else if(!looping()&&i!==active)cards[i].scrollIntoView({behavior:'smooth',block:'center'});else openFocus(i)});const caption=document.createElement('div');caption.className='work-mobile-caption';caption.innerHTML=`<span class="mobile-type">${projectPair(project.typeEn||project.type,project.typeZh||project.type)}</span><h2>${project.name}</h2><p>${projectPair(project.aboutEn||project.description,project.aboutZh||project.description)}</p><span class="work-mobile-palette" aria-hidden="true">${palettes[i%palettes.length].map(color=>`<i style="background:${color}"></i>`).join('')}</span>`;article.append(button,caption);stack.append(article);cards.push(article)});
// ── 构建右侧索引：点击后桌面端转动堆叠到该项目，移动端滚动到对应卡片。
projects.forEach((project,i)=>{const item=document.createElement('button');item.className='work-index-item';item.type='button';const colors=palettes[i%palettes.length];item.innerHTML=`<small>${projectPair(project.typeEn||project.type,project.typeZh||project.type)}</small><strong>${project.name}</strong><em></em><p>${projectPair(project.highlightsEn||project.aboutEn||project.description,project.highlightsZh||project.aboutZh||project.description)}</p><span class="work-palette" aria-hidden="true">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>`;item.setAttribute('aria-label',`Go to ${project.name}`);item.addEventListener('click',()=>{if(looping())quickSwitchTo(i);else cards[i].scrollIntoView({behavior:'smooth',block:'center'})});list.append(item);items.push(item)});
// 切换“当前项目”：刷新左侧信息栏 + 右侧索引高亮与 aria-current，并重绑 View project 按钮。
function setActive(i){
  if(i===active)return;
  const previous=active;
  if(previous>=0)playPageTurnSound();
  const p=projects[i],visit=document.getElementById('work-visit');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const infoNodes=[info.number,info.role,info.date,info.about].filter(Boolean);
  const indexText=item=>item?[item.querySelector('strong'),item.querySelector('p')].filter(Boolean):[];
  const previousNodes=previous>=0?indexText(items[previous]):[];
  const nextNodes=indexText(items[i]);
  const writeContent=()=>{
    active=i;
    info.role.innerHTML=projectPair(p.roleEn||p.role,p.roleZh||p.role);
    info.date.innerHTML=projectPair(p.date,p.yearZh||p.date);
    info.about.innerHTML=projectPair(p.aboutEn||p.description,p.aboutZh||p.description);
    info.number.textContent=String(i+1).padStart(2,'0');
    items.forEach((item,j)=>{
      item.classList.toggle('active',i===j);
      if(i===j)item.setAttribute('aria-current','true');
      else item.removeAttribute('aria-current');
    });
    visit.onclick=()=>openFocus(i);
  };
  if(previous<0||reduced){
    writeContent();
    return;
  }
  gsap.killTweensOf([...infoNodes,...previousNodes,...nextNodes]);
  const timeline=gsap.timeline();
  const fadeOut={filter:'blur(4px)',autoAlpha:0,y:6,duration:.12,ease:'power1.in'};
  const fadeInFrom={filter:'blur(5px)',autoAlpha:0,y:-5};
  const fadeInTo={filter:'blur(0px)',autoAlpha:1,y:0,duration:.28,
    ease:'power3.out',clearProps:'filter,opacity,visibility,transform'};

  // The left metadata and Selected Work number are one synchronized group.
  // Only the right-hand project index keeps its own subtle stagger.
  timeline.to(infoNodes,{...fadeOut});
  timeline.to(previousNodes,{...fadeOut,stagger:.01},0);
  timeline.call(writeContent);
  timeline.fromTo(infoNodes,{...fadeInFrom},{...fadeInTo},'>');
  timeline.fromTo(nextNodes,{...fadeInFrom},{...fadeInTo,stagger:.012},'<');
}
// 核心渲染：把每个卡片与当前 position 的环形距离换算成 CSS 变量
// (--stack-x / -y / -rotation / -yaw / -scale) 以及 z-index、opacity、visibility。
// 距离超过 2.25 的卡片直接 visibility:hidden，避免无谓绘制。
function render(){
  const frameVelocity=position-previousPosition;
  previousPosition=position;
  motionVelocity+=(frameVelocity-motionVelocity)*.34;
  motionBend+=(clamp(-1,1,motionVelocity*9)-motionBend)*.24;
  setActive(wrap(Math.round(position)));
  window.dispatchEvent(new CustomEvent('work:position', {detail: {position}}));
  const width=innerWidth,height=innerHeight;
  const stackWidth=stack.clientWidth;
  const cardWidth=Math.min(stackWidth*.58,400);
  const cardHeight=cardWidth/1.25;
  // The reference stack intentionally has asymmetric breathing room: the
  // first card above keeps about 70% visible, while the first below keeps
  // about 45% visible. Further cards continue the same rhythm.
  const upperStep=cardHeight*.70;
  const lowerStep=cardHeight*.45;
  cards.forEach((card,i)=>{const d=distance(i,position),abs=Math.abs(d),shown=abs<2.25;
    if(phoneLooping()){
      const visible=abs<1.55;
      card.style.visibility=visible?'visible':'hidden';
      card.style.pointerEvents='none';card.querySelector('button').style.pointerEvents=abs<1.45?'auto':'none';
      card.style.zIndex=String(100-Math.round(abs*20)+(d>0?0:1));
      card.style.opacity=visible?String(Math.max(0,1-Math.max(0,abs-1.05)*2)):'0';
      card.style.setProperty('--phone-x',`${d<0?-d*width*.34:-d*width*.37}px`);
      card.style.setProperty('--phone-y',`${d<0?d*height*.41:d*height*.45}px`);
      card.style.setProperty('--phone-rotation',`${abs*8+motionBend*abs*3}deg`);
      card.style.setProperty('--phone-yaw',`${-abs*9-motionBend*abs*5}deg`);
      card.style.setProperty('--phone-skew',`${motionBend*abs*3}deg`);
      card.style.setProperty('--phone-scale',String(1-Math.min(abs,1)*.02));
      card.style.setProperty('--mobile-caption-opacity',String(Math.max(0,1-abs*2.3)));
      if(visible)card.querySelector('img').loading='eager';
      return;
    }
    card.style.visibility=shown?'visible':'hidden';card.style.pointerEvents='none';card.querySelector('button').style.pointerEvents=abs<1.45?'auto':'none';
    card.style.zIndex=String(100-Math.round(abs*12)+(d>0?0:1));
    card.style.opacity=shown?String(Math.max(0,1-Math.max(0,abs-1.65)*1.5)):'0';
    card.style.setProperty('--stack-x',`${-d*Math.min(width*.045,88)+motionBend*abs*18}px`);
    card.style.setProperty('--stack-y',`${d<0?d*upperStep:d*lowerStep}px`);
    card.style.setProperty('--stack-rotation',`${d*15+motionBend*abs*5}deg`);
    card.style.setProperty('--stack-yaw',`${-d*9-motionBend*abs*7}deg`);
    card.style.setProperty('--stack-skew',`${motionBend*abs*3.5}deg`);
    card.style.setProperty('--stack-bend',String(Math.min(1,Math.abs(motionBend)*abs)));
    card.style.setProperty('--stack-scale',String(1-Math.min(abs,2)*.035+Math.abs(motionBend)*.012));
  });
  items.forEach((item,i)=>{const d=distance(i,position),abs=Math.abs(d);item.style.visibility=abs<3.2?'visible':'hidden';item.style.pointerEvents=abs<2.8?'auto':'none';item.style.setProperty('--index-y',`${d*Math.min(height*.19,185)}px`);item.style.opacity=abs<.5?'1':String(Math.max(.16,.35-abs*.08))});
}
// ── 动画循环：rAF 节流 + 指数缓动（每帧逼近目标 16%）+ 停止输入 180ms 后吸附到整数。
function scheduleFrame(){if(framePending)return;framePending=true;requestAnimationFrame(tick)}
function tick(){position+=(targetPosition-position)*(quickSwitch?.42:.16);if(Math.abs(targetPosition-position)<.001){position=targetPosition;quickSwitch=false}render();if(position!==targetPosition||Math.abs(motionBend)>.002)requestAnimationFrame(tick);else framePending=false}
function queueSnap(){clearTimeout(snapTimer);snapTimer=setTimeout(()=>{targetPosition=Math.round(targetPosition);scheduleFrame()},180)}
function quickSwitchTo(i){if(focused>=0)return;clearTimeout(snapTimer);targetPosition=position+distance(i,position);quickSwitch=true;if(matchMedia('(prefers-reduced-motion: reduce)').matches){position=targetPosition;quickSwitch=false;render()}else scheduleFrame()}
addEventListener('work:quick-switch',event=>{if(looping()&&Number.isInteger(event.detail?.index))quickSwitchTo(wrap(event.detail.index))});
// ── 输入层：滚轮。deltaMode 归一化（1=行,2=页），单次增量限制在 ±2 个项目。
// focused >= 0（浮层打开）时全部短路，防止背景跟着转。
addEventListener('wheel',e=>{if(!looping()||focused>=0||phoneLooping()&&!e.target.closest('.work-stack'))return;e.preventDefault();withSound(()=>{});quickSwitch=false;const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);targetPosition+=Math.max(-2,Math.min(2,dy/520));scheduleFrame();queueSnap()},{passive:false});
// ── 输入层：触摸。以半屏高度为一个项目的位移基准。
let touchStartY=0,touchStartPosition=0,touchTracking=false;
addEventListener('touchstart',e=>{touchTracking=looping()&&focused<0&&(!phoneLooping()||!!e.target.closest('.work-stack'));if(!touchTracking)return;withSound(()=>{});touchStartY=e.touches[0].clientY;touchStartPosition=targetPosition},{passive:true});
addEventListener('touchmove',e=>{if(!touchTracking||focused>=0)return;e.preventDefault();quickSwitch=false;targetPosition=touchStartPosition+(touchStartY-e.touches[0].clientY)/(innerHeight*.55);scheduleFrame()},{passive:false});
addEventListener('touchend',()=>{if(touchTracking&&focused<0)queueSnap();touchTracking=false},{passive:true});
addEventListener('touchcancel',()=>{touchTracking=false},{passive:true});
addEventListener('keydown',e=>{if(!looping()||focused>=0)return;const move=({ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1})[e.key];if(move){e.preventDefault();withSound(()=>{});quickSwitch=false;targetPosition=Math.round(targetPosition)+move;scheduleFrame()}},{passive:false});
// ── 移动端路径：不接管滚动，只根据卡片几何中心找出最接近视口中心的那个并高亮。
function updateMobile(){if(looping())return;let closest=0,best=Infinity;cards.forEach((card,i)=>{const r=card.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-innerHeight/2);if(d<best){best=d;closest=i}if(r.bottom>0&&r.top<innerHeight*1.5)card.classList.add('is-visible')});setActive(closest)}
addEventListener('scroll',updateMobile,{passive:true});
// 跨断点切换时清空桌面端写在元素上的内联样式，交还给 CSS 与移动端逻辑。
addEventListener('resize',()=>{if(looping()){render()}else{cards.forEach(c=>{c.style.visibility='';c.style.pointerEvents='';c.querySelector('button').style.pointerEvents='';c.style.opacity='';c.style.zIndex=''});items.forEach(i=>{i.style.visibility='';i.style.pointerEvents='';i.style.opacity=''});active=-1;updateMobile()}});
if(looping())render();else updateMobile();
// ── 两级浮层：openFocus 预览 → openDetail 详情 → closeOverlays 关闭（Esc 同样触发）。
// i === 0 是特例：详情里额外注入 3 张远程图，并给出通往 fromanother.html 的案例链接。
const focus=document.getElementById('work-focus'),detail=document.getElementById('work-detail');
function openFocus(i){openDetail(i)}
let detailLoadToken=0, detailResizeObserver;
function openDetail(i){
  const token=++detailLoadToken;
  detailResizeObserver?.disconnect();
  detail.querySelectorAll('video').forEach(video=>video.pause());
  const p=projects[i]; focused=i; focus.hidden=true; detail.hidden=false;
  document.querySelector('.project-route-transition')?.remove();
  const projectTransition=document.createElement('div');
  projectTransition.className='page-transition project-route-transition';
  projectTransition.setAttribute('role','status');
  const transitionTitle=document.createElement('span');
  transitionTitle.className='page-transition__title';
  transitionTitle.textContent=p.name;
  projectTransition.append(transitionTitle);
  document.body.append(projectTransition);
  try{sessionStorage.setItem('portfolio-open-project',p.name)}catch{}
  const themeKey=`portfolio-theme:${p.name}`;
  let storedTheme;try{storedTheme=localStorage.getItem(themeKey)}catch{}
  const allowedThemes=['gray','black','white'];
  const chosenTheme=allowedThemes.includes(storedTheme)?storedTheme:(p.theme||'gray');
  detail.dataset.theme=chosenTheme;document.body.dataset.projectTheme=chosenTheme;
  detail.classList.toggle('urban-air', Boolean(p.urbanAir)); detail.classList.add('reference-detail'); document.body.style.overflow='hidden';
  detail.classList.toggle('reference-detail-wide', Boolean(p.gallery));
  let media;
  if(p.gallery){
    media=p.gallery.map(src=>({type:'image',src}));
    if(p.openingVideo) media.unshift({type:'video',src:p.openingVideo,poster:p.image});
  }
  else if(p.jingwutong) media=Array.from({length:18},(_,n)=>({type:'image',src:`assets/work/jingwutong/${n+1}.webp`}));
  else if(p.neonHound) media=Array.from({length:16},(_,n)=>({type:'image',src:`assets/work/neon-hound/${String(n+1).padStart(2,'0')}.webp`}));
  else if(p.urbanAir){
    const animated = new Set([3,6,8,9,11,14,17,20,21]);
    const base = 'assets/work/urban-air/revised/';
    media = [
      {type:'video',src:'assets/work/urban-air/video.mp4',poster:'assets/work/urban-air/cover-drone.webp'},
      ...Array.from({length:21},(_,i)=>{
        const n=i+1;
        if (n === 4) return {type:'image',src:'assets/work/urban-air/306b09acd5c363c6.png'};
        if (n === 5) return {type:'image',src:'assets/work/urban-air/4971e1bb1e25ecc0.png'};
        return animated.has(n)
          ? {type:'video',src:`${base}${n}.mp4`,poster:`${base}${n}.webp`,loop:true}
          : {type:'image',src:`${base}${n}.webp`};
      })
    ];
  } else if(i===0) media=[p.image,...['SbcAb0YDNv6PLqpq5XAlze41BM.jpg','F487AXTxDP4zFhdlhNPN7uwgOIk.jpg','ykCmCfzhgrEyaaT99BSLyOoMNM.jpg'].map(f=>`https://framerusercontent.com/images/${f}?width=1500`)].map(src=>({type:'image',src}));
  else media=[{type:'image',src:p.image}];
  const renderMedia=(m,n)=>m.type==='video'?`<video id="reference-media-${n}" ${m.loop ? 'autoplay muted loop' : 'controls'} playsinline preload="metadata" poster="${m.poster}"><source src="${m.src}" type="video/mp4"></video>`:`<div class="reference-image-frame"><img id="reference-media-${n}" src="${m.src}" alt="${p.name} ${n+1}" loading="${n?'lazy':'eager'}" decoding="async" ${n===0?'fetchpriority="high"':''}></div>`;
  detail.querySelector('.detail-body').innerHTML=`<div class="reference-loader" role="status" aria-label="Loading project"><span class="reference-loader-title">${p.name}</span></div><aside class="reference-info"><div class="reference-info-row"><span>${projectPair('About','项目介绍')}</span><p>${projectPair(p.aboutEn||p.description,p.aboutZh||p.description)}</p></div>${p.highlightsEn||p.highlightsZh?`<div class="reference-info-row"><span>${projectPair('Design Highlights','设计亮点')}</span><p>${projectPair(p.highlightsEn||'',p.highlightsZh||'')}</p></div>`:''}<div class="reference-info-row"><span>${projectPair('Project Type','作品类型')}</span><p>${projectPair(p.typeEn||p.type,p.typeZh||p.type)}</p></div><div class="reference-info-row"><span>${projectPair('Year','年份')}</span><p>${projectPair(p.yearEn||p.date,p.yearZh||p.date)}</p></div>${p.roleEn||p.roleZh?`<div class="reference-info-row"><span>${projectPair('Role','承担角色')}</span><p>${projectPair(p.roleEn||p.role,p.roleZh||p.role)}</p></div>`:''}${p.awards?`<div class="reference-info-row"><span>Recognition</span><p>${p.awards}</p></div>`:''}<div class="reference-theme-control"><label for="project-theme">Theme</label><select id="project-theme"><option value="gray">Gray</option><option value="black">Black</option><option value="white">White</option></select></div></aside><div class="reference-gallery">${media.map((m,n)=>n===0?`<div class="reference-opening">${renderMedia(m,n)}</div>`:renderMedia(m,n)).join('')}</div><nav class="reference-rail" aria-label="Project gallery">${media.map((m,n)=>`<button type="button" data-media-index="${n}" aria-label="${p.name} ${n+1}"><img src="${m.poster||m.src}" alt="" loading="lazy"></button>`).join('')}</nav><div class="reference-title">${p.name}</div><button type="button" class="reference-next"><span>Next project</span><strong>${projects[(i+1)%projects.length].name}</strong></button>`;
  const themeSelect=detail.querySelector('#project-theme');themeSelect.value=chosenTheme;
  themeSelect.addEventListener('change',()=>{const value=themeSelect.value;if(!allowedThemes.includes(value))return;detail.dataset.theme=value;document.body.dataset.projectTheme=value;try{localStorage.setItem(themeKey,value)}catch{}});
  detail.querySelector('.reference-next').addEventListener('click',()=>{openDetail((i+1)%projects.length);detail.scrollTo({top:0,behavior:'instant'});});
  const images=[...detail.querySelectorAll('.reference-gallery img')];
  images.forEach((image,index)=>{
    image.tabIndex=0;
    image.setAttribute('role','button');
    image.setAttribute('aria-label',image.alt+' — 查看大图');
    image.addEventListener('click',()=>openImageViewer(images,index));
    image.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();openImageViewer(images,index);}
    });
  });
  const railButtons=[...detail.querySelectorAll('.reference-rail button')];
  const mediaNodes=media.map((_,n)=>detail.querySelector(`#reference-media-${n}`));
  const rail=detail.querySelector('.reference-rail');
  const indicator=document.createElement('span');
  indicator.className='reference-rail-indicator';indicator.setAttribute('aria-hidden','true');rail.append(indicator);
  railButtons.forEach(button=>button.addEventListener('click',()=>{
    const node=mediaNodes[Number(button.dataset.mediaIndex)];
    const top=detail.scrollTop+node.getBoundingClientRect().top-detail.getBoundingClientRect().top-detail.clientHeight*.31;
    detail.scrollTo({top:Math.max(0,top),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }));
  const updateProgress=()=>{
    detail.classList.toggle('reference-scrolled',detail.scrollTop>24);
    const viewport=detail.getBoundingClientRect(), marker=viewport.top+viewport.height*.31;
    const positions=mediaNodes.map(node=>node.getBoundingClientRect().top);
    let lower=0;
    while(lower<positions.length-1 && marker>=positions[lower+1])lower++;
    const upper=Math.min(lower+1,positions.length-1);
    const span=positions[upper]-positions[lower];
    const fraction=upper===lower||span<=0?0:Math.max(0,Math.min(1,(marker-positions[lower])/span));
    const current=Math.min(railButtons.length-1,Math.round(lower+fraction));
    railButtons.forEach((button,n)=>{button.classList.toggle('is-active',n===current);if(n===current)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');});
    if(rail.clientHeight){
      const a=railButtons[lower],b=railButtons[upper];
      const top=a.offsetTop+(b.offsetTop-a.offsetTop)*fraction;
      const height=a.offsetHeight+(b.offsetHeight-a.offsetHeight)*fraction;
      indicator.style.height=`${height+6}px`;indicator.style.transform=`translateY(${top-3}px)`;
      indicator.dataset.progress=String(lower+fraction);
      rail.scrollTop=top-(rail.clientHeight-height)/2;
    }
    const last=mediaNodes[mediaNodes.length-1].getBoundingClientRect();
    detail.classList.toggle('reference-info-hidden',last.top+last.height/2<=viewport.top+viewport.height*.5);
  };
  detail.classList.remove('reference-ready','reference-scrolled');
  detail.onscroll=updateProgress;detail.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(updateProgress);
  if('ResizeObserver' in window){detailResizeObserver=new ResizeObserver(()=>{if(token===detailLoadToken&&!detail.hidden)updateProgress()});detailResizeObserver.observe(detail.querySelector('.reference-gallery'));detailResizeObserver.observe(rail);}
  const first=mediaNodes[0], reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready=first.tagName==='IMG'?(first.complete?Promise.resolve():new Promise(resolve=>{first.addEventListener('load',resolve,{once:true});first.addEventListener('error',resolve,{once:true});})):Promise.resolve();
  Promise.all([Promise.race([ready,new Promise(resolve=>setTimeout(resolve,1800))]),new Promise(resolve=>setTimeout(resolve,reduced?0:1100))]).then(()=>{if(token===detailLoadToken&&!detail.hidden){detail.classList.add('reference-ready');updateProgress();projectTransition.classList.add('is-leaving');setTimeout(()=>projectTransition.remove(),850);}});

}
const imageViewer=document.createElement('dialog');
imageViewer.className='work-image-viewer';
imageViewer.setAttribute('aria-label','作品图片查看器');
imageViewer.innerHTML=`<div class="work-viewer-top"><button type="button" data-close aria-label="关闭">CLOSE ×</button></div><div class="work-viewer-stage"><img alt=""></div><button type="button" class="work-viewer-prev" aria-label="上一张">PREVIOUS</button><button type="button" class="work-viewer-next" aria-label="下一张">NEXT</button><div class="work-viewer-bottom"><span class="work-viewer-title"></span><div class="work-viewer-tools"><button type="button" data-out aria-label="缩小">−</button><button type="button" data-in aria-label="放大">+</button><span class="work-viewer-count" aria-live="polite"></span></div></div>`;
document.body.append(imageViewer);
let viewerImages=[], viewerIndex=0, viewerScale=1, viewerTrigger=null;
const viewerImage=imageViewer.querySelector('.work-viewer-stage img');
const viewerStage=imageViewer.querySelector('.work-viewer-stage');
function setViewerScale(scale){
  if(viewerScale===1&&scale>1){
    const fitWidth=viewerImage.getBoundingClientRect().width;
    if(!viewerImage.naturalWidth||!fitWidth) return;
    viewerImage.dataset.fitWidth=fitWidth;
  }
  viewerScale=Math.max(1,Math.min(4,scale));
  viewerImage.style.transform='';
  viewerImage.style.maxWidth=viewerScale===1?'100%':'none';
  viewerImage.style.maxHeight=viewerScale===1?'100%':'none';
  viewerImage.style.width=viewerScale===1?'':`${viewerImage.dataset.fitWidth*viewerScale}px`;
  viewerStage.classList.toggle('is-zoomed',viewerScale>1);
  viewerImage.style.cursor=viewerScale>1?'zoom-out':'zoom-in';
}
function renderImageViewer(){
  const image=viewerImages[viewerIndex];
  viewerImage.src=image.currentSrc||image.src;
  viewerImage.onload=()=>{viewerImage.dataset.fitWidth=viewerImage.getBoundingClientRect().width};
  viewerImage.alt=image.alt;
  imageViewer.querySelector('.work-viewer-title').textContent=projects[focused]?.name||'';
  imageViewer.querySelector('.work-viewer-count').textContent=`${String(viewerIndex+1).padStart(2,'0')} / ${String(viewerImages.length).padStart(2,'0')}`;
  imageViewer.querySelector('.work-viewer-prev').disabled=viewerImages.length<2;
  imageViewer.querySelector('.work-viewer-next').disabled=viewerImages.length<2;
  viewerStage.scrollTo(0,0);setViewerScale(1);
}
function openImageViewer(images,index){
  viewerImages=images;viewerIndex=index;viewerTrigger=images[index];
  renderImageViewer();imageViewer.showModal();
}
function changeViewerImage(step){viewerIndex=(viewerIndex+step+viewerImages.length)%viewerImages.length;renderImageViewer()}
imageViewer.querySelector('[data-close]').addEventListener('click',()=>imageViewer.close());
imageViewer.querySelector('.work-viewer-prev').addEventListener('click',()=>changeViewerImage(-1));
imageViewer.querySelector('.work-viewer-next').addEventListener('click',()=>changeViewerImage(1));
imageViewer.querySelector('[data-in]').addEventListener('click',()=>setViewerScale(viewerScale+.5));
imageViewer.querySelector('[data-out]').addEventListener('click',()=>setViewerScale(viewerScale-.5));
viewerImage.addEventListener('click',()=>setViewerScale(viewerScale===1?2:1));
imageViewer.addEventListener('click',event=>{if(event.target===imageViewer)imageViewer.close()});
imageViewer.addEventListener('close',()=>{setViewerScale(1);viewerTrigger?.focus({preventScroll:true})});
imageViewer.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();imageViewer.close()}
  else if(event.key==='ArrowLeft'){event.preventDefault();event.stopPropagation();changeViewerImage(-1)}
  else if(event.key==='ArrowRight'){event.preventDefault();event.stopPropagation();changeViewerImage(1)}
});
function closeOverlays(){document.querySelector('.project-route-transition')?.remove();try{sessionStorage.removeItem('portfolio-open-project')}catch{}delete document.body.dataset.projectTheme;detailLoadToken++;detailResizeObserver?.disconnect();detail.querySelectorAll('video').forEach(video=>video.pause());focus.hidden=true;detail.hidden=true;document.body.style.overflow='';focused=-1}focus.querySelector('.focus-close').onclick=closeOverlays;detail.querySelector('.detail-close').onclick=closeOverlays;addEventListener('keydown',e=>{if(e.key==='Escape')closeOverlays()});

try {
  const savedProject=document.documentElement.classList.contains('restoring-project') ? sessionStorage.getItem('portfolio-open-project') : null;
  const savedIndex=projects.findIndex(project=>project.name===savedProject);
  if(savedIndex>=0){document.getElementById('intro-loader')?.remove();openDetail(savedIndex)}
  else if(savedProject) sessionStorage.removeItem('portfolio-open-project');
} catch {}
document.documentElement.classList.remove('restoring-project');
addEventListener('pageshow',event=>{if(event.persisted)closeOverlays()});

// Compose the deck before the curtain moves, then start once it clears the screen.
const loader = document.getElementById('intro-loader');
const reducedEntrance = matchMedia('(prefers-reduced-motion: reduce)');
if (loader) {
  setTimeout(() => {
    if (!loader.isConnected) return;
    if (reducedEntrance.matches || getComputedStyle(loader).display === 'none') {
      loader.classList.add('is-done');
      return;
    }

    const timeline = gsap.timeline({ paused: true });
    const desktopEntrance = document.body.classList.contains('work-paper-ready');
    if (desktopEntrance) {
      window.dispatchEvent(new CustomEvent('work:entrance', { detail: { timeline } }));
    } else {
      timeline.fromTo(stack, { autoAlpha: 0, y: 16 }, {
        autoAlpha: 1, y: 0, duration: .55, ease: 'sine.out',
        clearProps: 'opacity,visibility,transform'
      });
    }
    timeline.fromTo(['.work-info', '.work-index'], { autoAlpha: 0, y: 6 }, {
      autoAlpha: 1, y: 0, duration: .48, stagger: .14, ease: 'power3.out',
      clearProps: 'opacity,visibility,transform'
    }, desktopEntrance ? '+=.04' : '+=.04');

    loader.classList.add('is-done');
    const curtain = loader.getAnimations().find(animation => animation.transitionProperty === 'transform');
    const reveal = () => reducedEntrance.matches ? timeline.progress(1) : timeline.play();
    if (curtain) curtain.finished.then(reveal, reveal);
    else reveal();
  }, reducedEntrance.matches ? 0 : 5500);
}
