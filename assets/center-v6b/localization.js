/* Keep dynamically mounted About chapters in step with the site's language. */
const translations = {
  'WORK':'作品', 'HISTORY':'经历', 'ABOUT':'关于', 'PLAYGROUND':'灵感实验室', 'CONTACT':'联系', '02 / EXPERIENCE':'02 / 工作经历',
  'PLAYFUL':'玩心', 'DESIGN.':'设计。', 'MAKE DESIGN FUN.':'让设计更有趣。', 'MAKE':'让', 'IT FUN.':'创意发生。', 'PLAYFUL DESIGN × CENTER':'玩心设计 × CENTER',
  '从阅读产品前端开发、网络安全数据产品，到 AI 城市安防与通信产品。向下滚动，WORK 和四段履历将作为一组内容持续向左移动。':'From front-end development for a reading product and cybersecurity data products to AI-powered urban safety and communications. Scroll down to move through the work history.',
  '阅文集团':'China Literature Group', '奇安信':'Qi An Xin', '旷视科技（AI）':'Megvii (AI)', '永鼎集团':'Etern Group',
  '前端工程师':'Front-end Engineer', 'UI 设计师 · 数据产品组长':'UI Designer · Data Product Team Lead', '产品交互设计师':'Product Interaction Designer', '产品经理':'Product Manager',
  '2023.11 — 至今':'2023.11 — Present', '工作内容':'Responsibilities', '工作产出':'Deliverables',
  '负责 QQ 阅读 PC 端及移动端页面开发，实现 UI 设计稿还原与前端功能开发。':'Developed QQ Reading desktop and mobile pages, translating UI designs into functional front-end experiences.',
  '使用 HTML、CSS、JavaScript 实现页面交互、动态效果及多端适配。':'Implemented page interactions, motion effects, and cross-device adaptation with HTML, CSS, and JavaScript.',
  '配合产品、设计及后端团队完成接口联调、功能测试与版本迭代。':'Worked with product, design, and back-end teams on API integration, functional testing, and iterative releases.',
  '多个版本的页面功能开发、兼容性测试及问题修复':'Delivered page features across multiple releases, compatibility testing, and issue fixes.',
  '参与 QQ 阅读 V2.0 版本升级，完成多端核心页面及功能开发。':'Contributed to the QQ Reading V2.0 upgrade, building core pages and features across devices.',
  '优化页面交互、兼容性及代码复用，提升页面稳定性与用户体验':'Improved interactions, compatibility, and code reuse to strengthen page stability and user experience.',
  '负责（网络安全、舆情分析、应急响应、数据治理、）产品设计构思与交互流程的设计方案。':'Designed product concepts and interaction flows for cybersecurity, public-opinion analysis, emergency response, and data-governance products.',
  '赋予产品性格，有产品独有调性和品牌感，产出业务组件和产品规范。':'Defined each product’s character and brand tone, and created business components and product standards.',
  '把控产品设计趋势和交互设计流程，判断设计方案的可行性和缺陷。':'Set product-design direction, managed interaction-design processes, and assessed the feasibility and gaps of design proposals.',
  '更新产品多端功能设计风格与平面、动效、线下物料的设计语言。':'Updated cross-platform product styles and the visual language for graphics, motion, and offline materials.',
  '给出（网络安全、舆情分析、应急响应、数据资产、）产品设计构思和产品交互流程的设计方案。':'Produced product concepts and interaction-flow proposals for cybersecurity, public-opinion analysis, emergency response, and data assets.',
  '输出多产品的初期的规划设计和风格设计走向，包括B端、C端、手持端、的设计产出。':'Created early plans and visual directions for multiple products, covering B2B, consumer, and handheld experiences.',
  '根据公司的宣传需要，输出BCS网络安全大会的logo、vi、线下物料、的视觉设计。':'Designed the logo, visual identity, and offline materials for the BCS Cybersecurity Conference.',
  '搭建设计规范平台、输出设计语言指南、原子库类目规格、深浅组件规范。':'Built a design-standards platform, design-language guidelines, atomic-library categories and specifications, and light/dark component standards.',
  '基于CV算法衍生的B端城市安防与城市管理产品，输出对应的交互视觉和产品优化方案。':'Designed interaction and visual solutions and product improvements for CV-driven B2B urban-safety and city-management products.',
  '对各个基线产品与项目输出大屏可视化设计方案与动画动效。':'Created large-screen data-visualization concepts and motion design for baseline products and projects.',
  '根据客户需求与相应CV算法，完成各种定制化产品交互与视觉设计方案。':'Delivered customized product interaction and visual solutions based on client requirements and CV algorithms.',
  '参与数据埋点、可用性测试、体验度量、等优化专班计划，不断优化产品体验。':'Participated in data instrumentation, usability testing, experience measurement, and optimization initiatives to continuously improve product experience.',
  '对安防展和品牌宣发等平面物料需求，输出相应PPT、易拉宝、宣传单等平面物料。':'Produced presentations, roll-up banners, flyers, and other graphic materials for security exhibitions and brand communications.',
  '输出安防产品（包括海外）、园区、智能lot设备、安防B端产品交互及视觉页面输出':'Delivered interaction and visual interfaces for security products (including overseas offerings), campuses, smart lot devices, and B2B security products.',
  '输出产品的交互、视觉、体验、UCD流程、等方案输出和友商的竞品分析报告。':'Produced product interaction, visual, and experience solutions, UCD process deliverables, and competitor-analysis reports.',
  '负责各个基线产品与项目推出的全息大屏，并制作智慧天眼可视化大屏设计方案与动画动效。':'Led holographic large-screen outputs for baseline products and projects, including Smart Sky Eye visualization and motion design.',
  '快速分析项目需求和项目原型方案，构建项目定制版的UI原型。':'Quickly analyzed project requirements and prototype concepts to build customized UI prototypes.',
  '根据客户需求，输出所需的项目需求文档、产品原型、高保真UI图、等工作':'Prepared project-requirement documents, product prototypes, high-fidelity UI designs, and related deliverables based on client needs.',
  '负责公司智慧公安项目线、大数据治理线、DPI管理线、的项目需求产品设计':'Led product design for the company’s smart public-security, big-data governance, and DPI management project lines.',
  '跟踪用户反馈，分析改进、不断优化和完善功能场景':'Tracked user feedback, identified improvements, and continuously refined functional scenarios.',
  '协同上下游不同角色工作，对项目的视觉、体验、功能需求进行回归验证':'Worked with cross-functional teams to validate visual quality, user experience, and functional requirements.',
  '输出公安项目（警务通、一窗办、接处警、一网通办、零信任）的产品交互及视觉页面输出':'Delivered product interaction and visual interfaces for public-security projects, including police mobile services, one-window services, incident handling, one-stop government services, and zero trust.',
  '输出大数据治理产品（服务共享平台、DPI数据、数据应用）输出定制化大屏可视化方案':'Created customized large-screen visualization solutions for data-governance products, including service-sharing platforms, DPI data, and data applications.',
  '完成客户反馈需求与建议，对负责项目的UI及交互的进行迭代升级。':'Iterated UI and interaction designs for assigned projects based on client feedback and suggestions.',
  '项目前端伴随，保证产品在页面还原度与交互体验方面做友好优化':'Provided front-end implementation support to improve design fidelity and interaction experience.',
  '对项目中同类化需求功能点，定期更新和新增-低代码模板框架':'Regularly updated and added low-code templates for recurring functional requirements across projects.',

  '好玩的设计，不设标准答案。':'Playful design, without a single right answer.', '让想象力跳出框框，让设计更有趣。':'Let imagination break the mold and make design more fun.',
  '波普艺术是自由的表达。':'Pop art is a free form of expression.', '让好奇心、想象力和有趣的设计一起发生。':'Let curiosity, imagination, and playful design come together.',
  'BACK TO TOP':'返回顶部', 'LET’S':'让我们', "LET'S":'让我们', 'CONNECT':'联系',
  '调节动效':'Motion settings', '拖动参数，页面实时生效。可复制参数交给 AI 修改。':'Adjust parameters to preview motion changes. Copy the settings for further editing.', '快速跳转':'Quick navigation',
  '线上 About':'About', '02 履历':'02 Experience', '03 粒子互动':'03 Particle interaction', '04 图片墙':'04 Gallery', '同轨连续左移':'Continuous horizontal scroll',
  '横向滚动节奏':'Horizontal scroll pace', '第四张停留':'Fourth card hold', 'Hover 淡入':'Hover fade-in', '图片起始缩放':'Initial image scale', '覆盖转场长度':'Cover transition length', '人物完整展示':'Full-figure hold', '粒子章节长度':'Particle chapter length',
  '照片墙滚动长度':'Gallery scroll length', '聚合初始尺寸':'Initial cluster size', '聚合初始旋转':'Initial cluster rotation', '点击放大':'Click to enlarge', '弹窗放大速度':'Lightbox animation speed', '复制给 AI 的参数':'Copy settings', '恢复推荐值':'Reset settings', 'WORK → 滑板过渡':'Work to skater transition', '照片聚散':'Photo animation',
  '此文件离线可用；如联网加载 GSAP，照片墙和弹窗会使用 GSAP 增强。四段工作经历及公司背景图已按工作经历资料表和对应图片素材更新。':'The gallery and lightbox use GSAP when available. The four career entries and company backgrounds follow the supplied experience sheet and matching image assets.'
};
// Dictionary entries are expressed in their source language; maintain explicit pairs.
const pairs = Object.entries(translations).map(([source,target]) => /[\u3400-\u9fff]/.test(source) ? [source,target] : [target,source]);
const bySource = new Map(pairs.flatMap(([zh,en])=>[[zh,{zh,en}],[en,{zh,en}]]));
const originalPairs = new WeakMap();
function localizeTree(root, lang) {
  if (!root) return;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node=walker.currentNode, raw=node.nodeValue, key=raw.trim().replace(/\s+/g,' ');
    const pair=originalPairs.get(node)||bySource.get(key);
    if (pair) { originalPairs.set(node,pair); node.nodeValue=raw.replace(raw.trim(), pair[lang]); }
  }
}
export function installChapterLocalization(root) {
  const frame=root.querySelector('#skater-frame');
  const translatedAttributes = [];
  function attr(selector, name, english) {
    const element=root.querySelector(selector);
    if (element) translatedAttributes.push({element,name,zh:element.getAttribute(name),en:english});
  }
  attr('#experience','aria-label','Work introduction and four experience panels');
  attr('#career-track','aria-label','Work introduction and four career panels');
  attr('.career-aside','aria-label','Work history introduction');
  attr('#prev-card','aria-label','Previous experience');
  attr('#next-card','aria-label','Next experience');
  ['China Literature Group','Qi An Xin','Megvii (AI)','Etern Group'].forEach((name,i)=>attr(`.career-card[data-stage="${i}"]`,'aria-label',`View ${name} experience`));
  const photoDescriptions=[
    'Illustrative China Literature reading-space background, not a verified company office photo',
    'Illustrative Qi An Xin cybersecurity command-center background, not a verified company office photo',
    'Illustrative Megvii AI city-management workspace background, not a verified company office photo',
    'Illustrative Etern Group optical-network module background, not a verified company office photo'
  ];
  photoDescriptions.forEach((text,i)=>attr(`.career-card[data-stage="${i}"] img`,'alt',text));
  const galleryDescriptions=['Designers collaborating around a computer','Developers reviewing code','Designers brainstorming','A product data presentation','A team hiking in the woods','Colleagues playing foosball','Colleagues watching a mountain sunset','Colleagues having a picnic'];
  galleryDescriptions.forEach((text,i)=>{attr(`.bento-tile:nth-child(${i+1})`,'aria-label',`Enlarge photo ${i+1}`);attr(`.bento-tile:nth-child(${i+1}) img`,'alt',`Illustrative scene: ${text.toLowerCase()}`);});
  attr('#make-it-matter','aria-label','Playful Design skater particle interaction');
  attr('#skater-frame','title','Playful Design skater particle interaction');
  attr('#gallery','aria-label','Photo gallery');
  attr('#photo-modal','aria-label','Enlarged photo');
  attr('#close-photo','aria-label','Close photo');
  const update=()=>{
    const lang=document.documentElement.lang.toLowerCase().startsWith('zh')?'zh':'en';
    localizeTree(root,lang);
    for (const item of translatedAttributes) item.element.setAttribute(item.name,item[lang]);
    try {if(frame.contentDocument?.body){frame.contentDocument.documentElement.lang=lang==='zh'?'zh-CN':'en'; localizeTree(frame.contentDocument.body,lang);}} catch {}
  };
  frame.addEventListener('load',update);
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  update();
}
