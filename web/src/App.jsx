import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Brain,
  BriefcaseBusiness,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Search,
  Sparkles,
  UploadCloud,
  XCircle,
  ChevronDown,
  X,
} from "lucide-react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:5000/api";

const jobTemplates = [
  {
    id: "junior_data_scientist",
    title: "Junior Data Scientist",
    text: "Junior Data Scientist ariyoruz. Adayin Python, SQL, pandas, numpy, scikit-learn, machine learning ve raporlama konularinda deneyimli olmasi beklenir.",
    skills: "python, sql, pandas, machine learning"
  },
  {
    id: "frontend_developer",
    title: "Frontend Developer (React)",
    text: "Şirketimiz bünyesinde modern web uygulamalarımızın geliştirilmesinde rol alacak Frontend Developer arıyoruz. Adayların HTML5, CSS3 ve modern JavaScript (ES6+) standartlarına hakim olması, React.js kütüphanesi ile en az 2 yıl aktif proje geliştirmiş olması gerekmektedir. Redux veya Context API ile state yönetimi yapmış, Git versiyon kontrol sistemini aktif kullanan ve Responsive tasarım (Tailwind CSS, Bootstrap) prensiplerine sadık adaylar önceliğimizdir. RESTful API entegrasyonu konusunda tecrübe tercih sebebidir.",
    skills: "react, javascript, html, css, redux, git"
  },
  {
    id: "backend_developer",
    title: "Backend Developer (Python / Django)",
    text: "Hızla büyüyen mikroservis mimarili projelerimizde görevlendirilmek üzere Python Backend Developer arayışımız bulunmaktadır. Tercihen Django veya FastAPI çatılarında deneyimli, RESTful API tasarlama ve dokümantasyon (Swagger/OpenAPI) konularına hakim, PostgreSQL ve Redis gibi veri tabanı sistemleriyle çalışmış adaylar aramaktayız. Docker container teknolojisine aşina olmak ve birim test yazma (pytest) alışkanlığına sahip olmak zorunlu kriterlerimiz arasındadır.",
    skills: "python, django, fastapi, postgresql, docker, rest api"
  },
  {
    id: "mobile_developer",
    title: "Mobile Developer (Flutter)",
    text: "Hem iOS hem de Android platformlarında yayında olan mobil uygulamalarımızın geliştirilmesi ve yeni özelliklerin eklenmesi için Flutter Developer arıyoruz. Dart programlama diline son derece hakim, Flutter SDK ile en az 1 yıl aktif uygulama geliştirmiş, Bloc veya Provider gibi state yönetim mimarilerini projelerinde uygulamış adaylar önceliğimizdir. Firebase (Auth, Firestore, Analytics) servisleri ve Google Play Store / App Store uygulama yükleme süreçlerinde deneyim aranmaktadır.",
    skills: "flutter, dart, bloc, firebase, ios, android"
  },
  {
    id: "devops_engineer",
    title: "DevOps Engineer",
    text: "Bulut altyapımızı yönetecek ve CI/CD süreçlerimizi otomatikleştirecek bir DevOps Engineer arıyoruz. Amazon Web Services (AWS) servislerinde (EC2, S3, RDS, EKS) derinlemesine bilgi sahibi, Docker ve Kubernetes ile konteyner orkestrasyonu yapabilen adaylar aramaktayız. Terraform ile Infrastructure as Code (IaC) süreçlerini yönetmiş, Jenkins, GitLab CI veya GitHub Actions ile sürekli entegrasyon/dağıtım hatları kurmuş, Linux sistem yönetimi ve Bash script yazma tecrübesine sahip adayların başvurularını bekliyoruz.",
    skills: "aws, docker, kubernetes, terraform, ci/cd, linux"
  },
  {
    id: "data_engineer",
    title: "Data Engineer",
    text: "Büyük veri analitiği altyapımızı kuracak ve veri boru hatlarımızı (data pipelines) optimize edecek Kıdemli Veri Mühendisi arıyoruz. Apache Spark veya Hadoop ekosistemlerinde tecrübeli, PySpark ve ileri düzey SQL bilgisine sahip adaylar aramaktayız. Apache Airflow ile iş akışı yönetimi yapmış, NoSQL (MongoDB, Cassandra) ve ilişkisel veri tabanlarının mimarisine hakim, AWS bulut veri araçları (Redshift, Athena) konusunda deneyimli adaylar tercih edilecektir.",
    skills: "spark, sql, python, airflow, nosql, big data"
  },
  {
    id: "qa_automation",
    title: "QA Software Automation Engineer",
    text: "Ürünlerimizin kalitesini garanti altına alacak Yazılım Test Otomasyon Mühendisi arıyoruz. Selenium WebDriver, Cypress veya Playwright kullanarak web uygulamaları için uçtan uca (E2E) test senaryoları yazabilen adaylar aramaktayız. Java veya JavaScript dillerinden en az birine hakim, API testi gerçekleştirmek için Postman kullanan ve CI/CD süreçlerinde otomatik test koşumunu deneyimlemiş adaylar aranmaktadır. Manuel test süreçlerini de gerektiğinde yürütebilecek titizlikte olunması beklenir.",
    skills: "selenium, cypress, automation, java, javascript, postman"
  },
  {
    id: "cyber_security",
    title: "Cyber Security Analyst",
    text: "Bilgi güvenliği operasyon merkezimizde (SOC) görev alacak Siber Güvenlik Analisti arıyoruz. SIEM araçları (Splunk, QRadar) ile log analizi ve tehdit avcılığı (threat hunting) yapabilen, siber saldırı vektörlerine ve OWASP Top 10 standartlarına hakim adaylar aramaktayız. Firewall, IDS/IPS sistemlerinin yönetimi konusunda bilgi sahibi, tercihen CEH (Certified Ethical Hacker) sertifikasına sahip ve sızma testleri (pentest) süreçlerinde deneyimli adaylar önceliğimizdir.",
    skills: "siem, splunk, owasp, network security, pentest, firewall"
  },
  {
    id: "fullstack_developer",
    title: "Full Stack Developer (.NET Core & Angular)",
    text: "Kurumsal projelerimizde hem frontend hem backend katmanlarında görev alacak Full Stack Developer arıyoruz. C# ve .NET Core (Web API, Entity Framework) ile backend geliştirebilen, frontend tarafında ise Angular (TypeScript) ile kullanıcı dostu arayüzler tasarlayabilen adaylar aramaktayız. SQL Server veri tabanı yönetiminde deneyimli, mikroservis mimarisine ve Git süreçlerine hakim adaylar tercih edilecektir.",
    skills: "dotnet, c#, angular, typescript, sql server, entity framework"
  },
  {
    id: "ai_engineer",
    title: "AI Engineer",
    text: "Doğal Dil İşleme (NLP) ve makine öğrenmesi modelleri geliştirerek akıllı çözümler üretecek Yapay Zeka Mühendisi arıyoruz. Python programlama dilinde uzman, PyTorch veya TensorFlow kütüphaneleriyle derin öğrenme modelleri eğitebilen, Hugging Face ekosistemini ve transformer modellerini (BERT, GPT vb.) kullanmış adaylar aramaktayız. NLTK, Spacy kütüphanelerinde deneyimli ve vektör veri tabanları (Pinecone, ChromaDB) ile çalışmış adayların başvurularını bekliyoruz.",
    skills: "python, pytorch, nlp, bert, tensorflow, machine learning"
  },
  {
    id: "product_manager",
    title: "Product Manager (Technical)",
    text: "Yazılım geliştirme ekiplerimiz ve iş birimlerimiz arasında köprü oluşturacak Teknik Ürün Yöneticisi arıyoruz. Agile/Scrum metodolojilerine hakim, Jira veya Asana gibi proje yönetim araçlarını aktif kullanabilen adaylar aramaktayız. Yazılım mimarilerini anlayacak düzeyde teknik arka plana sahip (tercihen eski yazılımcı), ürün yol haritası (roadmap) çizebilen, kullanıcı hikayeleri (user stories) ve teknik analiz dökümanları hazırlama konusunda tecrübeli adaylar aramaktayız.",
    skills: "product management, agile, scrum, jira, roadmap, technical analysis"
  },
  {
    id: "lawyer",
    title: "Corporate Lawyer (Spain)",
    text: "We are seeking a highly skilled Corporate Lawyer to join our international legal team in Spain. The ideal candidate will possess deep expertise in Spanish Corporate Law, commercial contracts, and M&A transactions. Key responsibilities include drafting, reviewing, and negotiating complex commercial agreements, advising international clients on cross-border business operations, and ensuring compliance with Spanish corporate regulations. Fluency in both English and Spanish (bilingual) is strictly required, along with an active registration in the Spanish Bar Association (Colegio de Abogados) and proven experience in corporate consulting.",
    skills: "corporate lawyer, spanish corporate law, contract negotiation, m&a, legal compliance, spanish bar association, bilingual english spanish",
    isSystem: true
  }
];

const datasetTemplates = [
  {
    id: "ds_information_technology",
    title: "IT Systems Administrator",
    category: "INFORMATION-TECHNOLOGY",
    text: "We are looking for an experienced IT Systems Administrator to manage and maintain our technology infrastructure. The ideal candidate will have hands-on experience with network administration, server management (Windows Server, Linux), and cloud platforms such as AWS or Azure. Responsibilities include system monitoring, hardware and software troubleshooting, cybersecurity protocols, user access management, and disaster recovery planning. Proficiency in scripting (PowerShell, Bash) and familiarity with virtualization technologies (VMware, Hyper-V) are required.",
    skills: "network administration, windows server, linux, aws, azure, cybersecurity, powershell, virtualization",
    isSystemDataset: true
  },
  {
    id: "ds_business_development",
    title: "Business Development Manager",
    category: "BUSINESS-DEVELOPMENT",
    text: "We are seeking a results-driven Business Development Manager to identify new market opportunities and build strategic partnerships. The successful candidate will have a proven track record in B2B sales, account management, and revenue growth strategies. Key responsibilities include lead generation, client acquisition, negotiation of high-value contracts, market research, and cross-functional collaboration with sales and marketing teams. Strong communication skills, CRM proficiency (Salesforce, HubSpot), and experience in strategic planning are essential.",
    skills: "business development, b2b sales, crm, salesforce, negotiation, market research, strategic planning, account management",
    isSystemDataset: true
  },
  {
    id: "ds_advocate",
    title: "Legal Advocate / Litigation Attorney",
    category: "ADVOCATE",
    text: "We are looking for a skilled Legal Advocate to represent clients in civil and criminal proceedings. The candidate must have extensive courtroom experience, strong legal research capabilities, and expertise in drafting pleadings, motions, and legal briefs. Responsibilities include client counseling, case preparation, appearing before courts and tribunals, and ensuring compliance with legal regulations. Membership in the Bar Association is mandatory. Experience in corporate law, contract disputes, or criminal defense is preferred.",
    skills: "litigation, legal research, court proceedings, contract law, legal drafting, bar association, client counseling, case management",
    isSystemDataset: true
  },
  {
    id: "ds_chef",
    title: "Executive Chef / Head Chef",
    category: "CHEF",
    text: "We are looking for a passionate and experienced Executive Chef to lead our kitchen operations. The ideal candidate will have culinary school training or equivalent professional experience, with expertise in menu development, food cost management, and kitchen team leadership. Responsibilities include designing seasonal menus, ensuring food safety and hygiene standards (HACCP), managing kitchen staff, overseeing food procurement, and maintaining quality consistency. Experience in fine dining, hotel kitchens, or restaurant management is preferred.",
    skills: "menu development, food safety, haccp, kitchen management, culinary arts, food cost control, team leadership, procurement",
    isSystemDataset: true
  },
  {
    id: "ds_finance",
    title: "Financial Analyst",
    category: "FINANCE",
    text: "We are seeking a detail-oriented Financial Analyst to support our finance team with budgeting, forecasting, and financial reporting. The candidate should be proficient in financial modeling, variance analysis, and data-driven decision making. Key responsibilities include preparing monthly financial reports, analyzing business performance, supporting the annual budgeting process, and conducting investment analysis. Advanced Excel skills, experience with ERP systems (SAP, Oracle), and knowledge of IFRS or GAAP standards are required.",
    skills: "financial modeling, excel, budgeting, forecasting, financial reporting, sap, ifrs, gaap, investment analysis",
    isSystemDataset: true
  },
  {
    id: "ds_engineering",
    title: "Mechanical / Civil Engineer",
    category: "ENGINEERING",
    text: "We are hiring a qualified Engineer to design, develop, and oversee technical projects. The candidate should have a degree in Mechanical, Civil, or Electrical Engineering and hands-on project experience. Responsibilities include technical drawings preparation (AutoCAD, SolidWorks), project planning and supervision, compliance with engineering standards and safety regulations, and coordination with contractors. Knowledge of structural analysis, project management (PMP), and material specifications is required.",
    skills: "autocad, solidworks, project management, structural analysis, engineering design, safety regulations, technical drawing, pmp",
    isSystemDataset: true
  },
  {
    id: "ds_accountant",
    title: "Senior Accountant / CPA",
    category: "ACCOUNTANT",
    text: "We are looking for a certified and experienced Accountant to handle our financial records and compliance. The ideal candidate will manage general ledger, accounts payable and receivable, payroll processing, and tax filings. Key responsibilities include month-end closing, bank reconciliations, financial statement preparation, and audit support. Proficiency in accounting software (QuickBooks, SAP, Xero), strong knowledge of tax regulations, and CPA certification are required.",
    skills: "accounting, general ledger, accounts payable, accounts receivable, payroll, tax compliance, quickbooks, sap, cpa, financial statements",
    isSystemDataset: true
  },
  {
    id: "ds_fitness",
    title: "Personal Trainer / Fitness Coach",
    category: "FITNESS",
    text: "We are seeking a certified Fitness Trainer to design and deliver personalized exercise programs for our clients. The ideal candidate will hold a recognized fitness certification (ACE, NASM, ACSM), have experience in strength training, cardiovascular conditioning, and nutrition guidance. Responsibilities include conducting fitness assessments, creating customized workout plans, motivating clients to achieve health goals, and tracking progress. Group fitness instruction and knowledge of injury prevention are a plus.",
    skills: "personal training, strength training, fitness assessment, nutrition guidance, ace certification, nasm, injury prevention, group fitness",
    isSystemDataset: true
  },
  {
    id: "ds_aviation",
    title: "Commercial Pilot / Aviation Officer",
    category: "AVIATION",
    text: "We are recruiting an experienced Commercial Pilot or Aviation Operations Officer to join our team. The candidate must hold a valid ATPL or CPL license with Instrument Rating (IR), have significant flight hours (minimum 1500 hours), and a clean safety record. Responsibilities include flight planning, pre-flight inspections, passenger safety management, communication with ATC, and compliance with aviation regulations (ICAO, FAA/EASA). CRM (Crew Resource Management) training and multi-engine type rating are required.",
    skills: "atpl, cpl, instrument rating, flight operations, aviation safety, icao, faa, easa, crew resource management, flight planning",
    isSystemDataset: true
  },
  {
    id: "ds_sales",
    title: "Sales Representative / Account Executive",
    category: "SALES",
    text: "We are looking for a target-driven Sales Representative to grow our customer base and achieve revenue targets. The successful candidate will have proven experience in B2C or B2B sales, with strong skills in prospecting, pitching, and closing deals. Responsibilities include managing a sales pipeline, conducting product demonstrations, handling objections, maintaining client relationships, and reporting via CRM tools (Salesforce, Pipedrive). A results-oriented mindset and excellent communication skills are essential.",
    skills: "sales, b2c, b2b, crm, salesforce, lead generation, negotiation, client relationship management, pipeline management",
    isSystemDataset: true
  },
  {
    id: "ds_healthcare",
    title: "Clinical Nurse / Healthcare Professional",
    category: "HEALTHCARE",
    text: "We are seeking a qualified Healthcare Professional (RN, NP, or equivalent) to provide high-quality patient care in a clinical or hospital setting. Responsibilities include patient assessment, administering medications, wound care, monitoring vital signs, collaborating with physicians, and maintaining accurate medical records (EMR/EHR). The candidate must hold a valid nursing license, have experience in acute or primary care, and demonstrate strong clinical judgment and compassionate patient communication.",
    skills: "patient care, clinical assessment, medication administration, emr, ehr, nursing, wound care, vital signs monitoring, healthcare",
    isSystemDataset: true
  },
  {
    id: "ds_consultant",
    title: "Management Consultant",
    category: "CONSULTANT",
    text: "We are seeking a strategic Management Consultant to help our clients improve business performance. The ideal candidate will have experience in process improvement, organizational design, and change management. Responsibilities include conducting stakeholder interviews, analyzing business processes, preparing recommendations and presentations, facilitating workshops, and supporting implementation of strategic initiatives. Strong analytical skills, proficiency in PowerPoint and Excel, and experience in a consulting firm are preferred.",
    skills: "management consulting, process improvement, stakeholder management, change management, business analysis, powerpoint, excel, strategic planning",
    isSystemDataset: true
  },
  {
    id: "ds_banking",
    title: "Bank Relationship Manager / Credit Analyst",
    category: "BANKING",
    text: "We are hiring a Banking Professional to manage client portfolios and assess credit risk for corporate and retail customers. The candidate should have experience in credit analysis, loan structuring, KYC/AML compliance, and financial statement evaluation. Responsibilities include building client relationships, conducting risk assessments, processing loan applications, cross-selling banking products, and ensuring regulatory compliance. Knowledge of Basel III, banking regulations, and financial modeling is required.",
    skills: "credit analysis, kyc, aml, loan structuring, financial statements, risk assessment, banking regulations, basel iii, relationship management",
    isSystemDataset: true
  },
  {
    id: "ds_construction",
    title: "Construction Project Manager / Site Engineer",
    category: "CONSTRUCTION",
    text: "We are looking for an experienced Construction Project Manager to oversee building projects from planning to completion. The candidate will manage subcontractors, timelines, budgets, and quality control on site. Responsibilities include reading construction drawings, coordinating with architects and engineers, ensuring HSE compliance, managing procurement, and preparing progress reports. Experience with project management software (Primavera, MS Project), knowledge of building codes, and PMP or PRINCE2 certification are preferred.",
    skills: "construction management, project planning, autocad, ms project, primavera, hse, building codes, subcontractor management, cost control",
    isSystemDataset: true
  },
  {
    id: "ds_public_relations",
    title: "Public Relations Manager / Communications Specialist",
    category: "PUBLIC-RELATIONS",
    text: "We are seeking a skilled Public Relations Manager to build and maintain our brand reputation. The candidate will manage media relations, write press releases, coordinate events, and develop communication strategies. Responsibilities include handling crisis communications, monitoring media coverage, managing social media presence, and building relationships with journalists and influencers. Strong writing skills, experience with PR tools (Cision, Meltwater), and a background in journalism or communications are preferred.",
    skills: "public relations, media relations, press release writing, crisis communication, social media, brand management, event coordination, cision",
    isSystemDataset: true
  },
  {
    id: "ds_hr",
    title: "Human Resources Manager / HR Business Partner",
    category: "HR",
    text: "We are looking for an experienced HR Manager to lead talent acquisition, employee relations, and organizational development initiatives. Responsibilities include managing the full recruitment cycle, onboarding programs, performance management, compensation and benefits, and HR policy development. The candidate should have experience with HRIS systems (Workday, SAP SuccessFactors), strong knowledge of labor law, and the ability to partner with senior leadership on workforce planning. SHRM or CIPD certification is a plus.",
    skills: "recruitment, talent acquisition, hr policy, performance management, hris, workday, labor law, onboarding, compensation and benefits",
    isSystemDataset: true
  },
  {
    id: "ds_designer",
    title: "Graphic Designer / UI-UX Designer",
    category: "DESIGNER",
    text: "We are seeking a creative Graphic and UI/UX Designer to craft compelling visual experiences for our digital and print channels. The candidate should have a strong portfolio demonstrating proficiency in Adobe Creative Suite (Photoshop, Illustrator, InDesign), Figma, and Sketch. Responsibilities include designing marketing materials, website interfaces, mobile app screens, brand identity assets, and social media graphics. Knowledge of user research, wireframing, prototyping, and accessibility standards is highly valued.",
    skills: "graphic design, ui ux, figma, adobe photoshop, illustrator, sketch, wireframing, prototyping, brand identity, typography",
    isSystemDataset: true
  },
  {
    id: "ds_arts",
    title: "Fine Arts Professional / Creative Director",
    category: "ARTS",
    text: "We are seeking a talented Arts Professional or Creative Director to lead creative projects and inspire our artistic team. The ideal candidate will have a background in fine arts, visual arts, or performing arts, with experience managing creative workflows and collaborating with clients or production teams. Responsibilities include concept development, art direction, overseeing creative production, and ensuring artistic quality. A compelling portfolio, knowledge of current artistic trends, and experience in gallery, theater, or media production environments are preferred.",
    skills: "fine arts, art direction, creative direction, visual arts, concept development, portfolio, production management, creative strategy",
    isSystemDataset: true
  },
  {
    id: "ds_teacher",
    title: "Teacher / Educational Instructor",
    category: "TEACHER",
    text: "We are looking for a dedicated and passionate Teacher to educate and inspire students. The candidate should hold a teaching certificate or degree in Education, with experience in curriculum development and classroom management. Responsibilities include lesson planning, delivering engaging instruction, assessing student progress, communicating with parents, and maintaining an inclusive learning environment. Familiarity with modern educational technology (Google Classroom, LMS platforms), differentiated instruction techniques, and special education needs awareness are valued.",
    skills: "lesson planning, curriculum development, classroom management, student assessment, educational technology, google classroom, differentiated instruction",
    isSystemDataset: true
  },
  {
    id: "ds_apparel",
    title: "Fashion Designer / Apparel Product Developer",
    category: "APPAREL",
    text: "We are seeking a creative Apparel Designer or Product Developer to join our fashion team. The candidate should have experience in garment construction, textile sourcing, and trend forecasting. Responsibilities include designing seasonal collections, creating technical specifications and tech packs, collaborating with manufacturers, and ensuring quality control throughout production. Proficiency in Adobe Illustrator, pattern making software, and knowledge of sustainable fashion practices are required.",
    skills: "fashion design, garment construction, textile sourcing, trend forecasting, adobe illustrator, tech packs, pattern making, quality control, sustainable fashion",
    isSystemDataset: true
  },
  {
    id: "ds_digital_media",
    title: "Digital Media Specialist / Content Producer",
    category: "DIGITAL-MEDIA",
    text: "We are looking for a Digital Media Specialist to create and distribute engaging content across digital platforms. The candidate should have experience in video production, social media management, content strategy, and digital marketing. Responsibilities include producing multimedia content (video, photography, podcasts), managing editorial calendars, growing audience engagement, analyzing performance metrics, and collaborating with creative teams. Proficiency in Adobe Premiere Pro, After Effects, and familiarity with SEO and paid social advertising are required.",
    skills: "digital media, video production, social media management, content strategy, adobe premiere, after effects, seo, digital marketing, analytics",
    isSystemDataset: true
  },
  {
    id: "ds_agriculture",
    title: "Agronomist / Agricultural Manager",
    category: "AGRICULTURE",
    text: "We are seeking a qualified Agronomist or Agricultural Manager to optimize crop production and farm operations. The candidate should have a degree in Agriculture, Agronomy, or related field, with hands-on experience in soil science, crop management, pest control, and irrigation systems. Responsibilities include developing crop plans, monitoring plant health, advising on fertilization and pesticide application, ensuring compliance with agricultural regulations, and implementing sustainable farming practices.",
    skills: "agronomy, crop management, soil science, pest control, irrigation, fertilization, sustainable farming, agricultural regulations, farm management",
    isSystemDataset: true
  },
  {
    id: "ds_automobile",
    title: "Automotive Engineer / Service Technician",
    category: "AUTOMOBILE",
    text: "We are looking for an experienced Automotive Engineer or Service Technician to diagnose, repair, and maintain vehicles. The candidate should have technical certification (ASE) or an automotive engineering degree, with expertise in engine systems, transmission, electrical diagnostics, and vehicle inspection. Responsibilities include performing scheduled maintenance, diagnosing faults using diagnostic tools (OBD), preparing repair estimates, and ensuring compliance with safety standards. Experience with hybrid or electric vehicle systems is a strong advantage.",
    skills: "automotive engineering, vehicle diagnostics, obd, engine repair, transmission, electrical systems, ase certification, hybrid vehicles, maintenance",
    isSystemDataset: true
  },
  {
    id: "ds_bpo",
    title: "BPO Customer Service / Process Analyst",
    category: "BPO",
    text: "We are hiring a BPO (Business Process Outsourcing) professional for customer service and back-office operations. The candidate will handle inbound and outbound customer interactions, resolve service inquiries, process transactions, and maintain data accuracy. Responsibilities include following SOPs, meeting KPI targets (AHT, CSAT, FCR), escalating complex issues, and contributing to process improvement initiatives. Proficiency in CRM tools, strong communication skills, and experience in call center or shared services environments are required.",
    skills: "customer service, bpo, crm, call center, kpi management, sop, data processing, communication skills, back office operations",
    isSystemDataset: true
  }
];

function App() {
  const [jobText, setJobText] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [method, setMethod] = useState("hybrid");
  const [resumeFile, setResumeFile] = useState(null);
  const [datasetFile, setDatasetFile] = useState(null);
  const [singleResult, setSingleResult] = useState(null);
  const [rankResults, setRankResults] = useState([]);
  const [datasetCount, setDatasetCount] = useState(0);
  const [health, setHealth] = useState(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState("");
  const [progress, setProgress] = useState(null);
  const [rankingMetrics, setRankingMetrics] = useState(null);
  const [singlePerformance, setSinglePerformance] = useState(null);
  const [datasetPerformance, setDatasetPerformance] = useState(null);

  const [customTemplates, setCustomTemplates] = useState(() => {
    try {
      const stored = localStorage.getItem("cv_analiz_custom_templates");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [showModal, setShowModal] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [selectedTemplateCategory, setSelectedTemplateCategory] = useState("");

  function handleDeleteCustomTemplate(id) {
    const updated = customTemplates.filter(t => t.id !== id);
    setCustomTemplates(updated);
    localStorage.setItem("cv_analiz_custom_templates", JSON.stringify(updated));
    if (selectedTemplateId === id) {
      setSelectedTemplateId("");
      setJobText("");
      setRequiredSkills("");
    }
  }

  function openAddTemplateModal() {
    if (!jobText.trim() || !requiredSkills.trim()) {
      setError("Şablon oluşturabilmek için önce İş İlanı Metni ve Zorunlu Beceriler alanlarını doldurmalısınız.");
      return;
    }
    setError("");
    setNewTemplateTitle("");
    setShowModal(true);
  }

  function handleSaveTemplate() {
    if (!newTemplateTitle.trim()) {
      alert("Lütfen şablon için bir başlık girin.");
      return;
    }
    const newJob = {
      id: "custom_" + Date.now(),
      title: newTemplateTitle,
      text: jobText,
      skills: requiredSkills
    };
    const updated = [...customTemplates, newJob];
    setCustomTemplates(updated);
    localStorage.setItem("cv_analiz_custom_templates", JSON.stringify(updated));
    setShowModal(false);
  }

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((response) => response.json())
      .then(setHealth)
      .catch(() => setHealth({ ok: false, message: "Local API kapali" }));
  }, []);

  const filteredRows = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return rankResults;
    return rankResults.filter((row) => JSON.stringify(row).toLowerCase().includes(term));
  }, [rankResults, query]);

  async function submitSingle() {
    if (!resumeFile) {
      setError("Once CV dosyasi sec.");
      return;
    }
    await postForm("analyze", { resume_file: resumeFile }, "single");
  }

  async function submitDataset() {
    if (!datasetFile) {
      setError("Once CSV dataset dosyasi sec.");
      return;
    }
    await postForm("rank", { resumes_csv: datasetFile }, "dataset");
  }

  async function cancelDataset() {
    try {
      await fetch(`${API_BASE}/cancel`, { method: "POST" });
    } catch (e) {}
  }

  async function postForm(endpoint, files, mode) {
    if (!jobText.trim()) {
      setError("Is ilani metni bos olamaz.");
      return;
    }

    const form = new FormData();
    form.append("job_text", jobText);
    form.append("required_skills", requiredSkills);
    form.append("method", method);
    if (selectedTemplateCategory) form.append("target_category", selectedTemplateCategory);
    Object.entries(files).forEach(([key, value]) => form.append(key, value));

    let progressInterval;
    if (mode === "dataset") {
      setProgress({ step: "Analiz başlatılıyor...", percentage: 0 });
      progressInterval = setInterval(async () => {
        try {
          const res = await fetch(`${API_BASE}/progress`);
          const data = await res.json();
          setProgress(data);
        } catch (e) {}
      }, 500);
    }

    let isCancelled = false;
    try {
      setLoading(mode);
      setError("");
      const response = await fetch(`${API_BASE}/${endpoint}`, { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 499 || (payload.error && payload.error.includes("iptal"))) {
          isCancelled = true;
        }
        throw new Error(payload.error || "Analiz basarisiz.");
      }

      if (mode === "single") {
        setSingleResult(payload.result);
        setSinglePerformance(payload.performance || null);
      } else {
        setRankResults(payload.results || []);
        setDatasetCount(payload.resume_count || 0);
        setRankingMetrics(payload.ranking_metrics || null);
        setDatasetPerformance(payload.performance || null);
      }
    } catch (err) {
      if (err.message && err.message.includes("iptal")) {
        isCancelled = true;
      }
      setError(err.message);
    } finally {
      setLoading("");
      if (progressInterval) {
        clearInterval(progressInterval);
        setProgress(prev => {
          if (!prev) return null;
          if (isCancelled) {
            return { ...prev, step: "İşlem İptal Edildi" };
          }
          return { ...prev, percentage: 100, step: "Tamamlandı!" };
        });
        setTimeout(() => setProgress(null), 3000);
      }
    }
  }

  return (
    <main className="min-h-screen p-8 max-w-[1440px] mx-auto">
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-teal-700 text-sm font-extrabold tracking-widest uppercase mb-1">SBERT İle CV Analizi</p>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">CV ve İş İlanı Uygunluk Skoru</h1>
        </div>
        <StatusPill health={health} />
      </header>

      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl mb-6 p-4 shadow-sm animate-fade-in">
          <XCircle size={20} className="shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <section className="grid lg:grid-cols-[420px_1fr] gap-8 items-start">
        <form className="glass-panel sticky top-6" onSubmit={(event) => event.preventDefault()}>
          <div className="flex items-center gap-3 mb-6">
            <BriefcaseBusiness size={24} className="text-teal-700" />
            <h2 className="text-2xl font-bold text-gray-900">Analiz Girdileri</h2>
          </div>

          <div className="block mb-5">
            <div className="flex justify-between items-center mb-2">
              <label htmlFor="template-select" className="text-sm font-semibold text-gray-700">Hazır Şablon Seç</label>
              <button
                type="button"
                className="flex items-center gap-1 px-3 py-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium transition-colors shadow-sm cursor-pointer"
                onClick={openAddTemplateModal}
                title="Mevcut metinleri yeni şablon olarak kaydet"
              >
                <Plus size={14} />
                <span>Şablon Ekle</span>
              </button>
            </div>
            <CustomDropdown
              selectedId={selectedTemplateId}
              customTemplates={customTemplates}
              onSelect={(id) => {
                setSelectedTemplateId(id);
                const allTemplates = [...jobTemplates, ...datasetTemplates, ...customTemplates];
                const selected = allTemplates.find(j => j.id === id);
                if (selected) {
                  setJobText(selected.text);
                  setRequiredSkills(selected.skills);
                  setSelectedTemplateCategory(selected.category || "");
                } else {
                  setJobText("");
                  setRequiredSkills("");
                  setSelectedTemplateCategory("");
                }
              }}
              onDeleteCustom={handleDeleteCustomTemplate}
            />
          </div>

          <div className="block mb-5">
            <div className="flex justify-between items-center mb-2">
              <label htmlFor="job-text" className="text-sm font-semibold text-gray-700">İş ilanı metni</label>
            </div>
            <textarea 
              id="job-text"
              className="glass-input resize-y min-h-[120px]" 
              value={jobText} 
              onChange={(event) => setJobText(event.target.value)} 
              rows={6} 
            />
          </div>

          <div className="block mb-5">
            <div className="flex justify-between items-center mb-2">
              <label htmlFor="required-skills" className="text-sm font-semibold text-gray-700">Zorunlu beceriler</label>
            </div>
            <input 
              id="required-skills"
              className="glass-input" 
              value={requiredSkills} 
              onChange={(event) => setRequiredSkills(event.target.value)} 
            />
          </div>

          <div className="block mb-6">
            <span className="block text-sm font-semibold text-gray-700 mb-2">Skor Yöntemi</span>
            <div className="flex bg-gray-100 p-1 rounded-xl">
              {["hybrid", "sbert", "tfidf"].map((item) => (
                <button
                  key={item}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${method === item ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  type="button"
                  onClick={() => setMethod(item)}
                >
                  {item.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <UploadBox
              icon={<FileText size={24} />}
              label="Kendi CV Dosyan"
              file={resumeFile}
              accept=".txt,.pdf,.docx,.csv"
              onChange={setResumeFile}
            />
            <UploadBox
              icon={<FileSpreadsheet size={24} />}
              label="CV Dataset CSV"
              file={datasetFile}
              accept=".csv"
              onChange={setDatasetFile}
            />
          </div>

          <div className="flex gap-3">
            <button className="btn-secondary flex-1" type="button" onClick={submitSingle} disabled={loading === "single"}>
              CV Skoru
            </button>
            {loading === "dataset" ? (
              <button className="btn-cancel flex-[2]" type="button" onClick={cancelDataset}>
                <XCircle size={20} />
                İşlemi İptal Et
              </button>
            ) : (
              <button className="btn-primary flex-[2]" type="button" onClick={submitDataset}>
                <BarChart3 size={20} />
                Dataset Analiz Et
              </button>
            )}
          </div>
        </form>

        <section className="flex flex-col gap-8">
          <ScorePanel result={singleResult} file={resumeFile} performance={singlePerformance} />
          <RankingPanel rows={filteredRows} total={datasetCount} query={query} setQuery={setQuery} progress={progress} file={datasetFile} metrics={rankingMetrics} performance={datasetPerformance} />
        </section>
      </section>
      
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveTemplate();
            }}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md animate-slide-up"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-2">Yeni Şablon Kaydet</h3>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              Mevcut formdaki iş ilanı metnini ve zorunlu becerileri kendi özel şablonunuz olarak kütüphanenize kaydedin.
            </p>
            
            <label className="block mb-6">
              <span className="block text-sm font-semibold text-gray-700 mb-2">Şablon Başlığı</span>
              <input
                className="glass-input"
                value={newTemplateTitle}
                onChange={(e) => setNewTemplateTitle(e.target.value)}
                placeholder="Örn: Kıdemli Python Geliştirici"
                autoFocus
              />
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                className="btn-secondary px-5 py-2"
                onClick={() => setShowModal(false)}
              >
                İptal
              </button>
              <button
                type="submit"
                className="btn-primary px-5 py-2"
              >
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function StatusPill({ health }) {
  const ok = health?.ok;
  return (
    <div className={`flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-xl border ${ok ? "bg-teal-50 border-teal-200 text-teal-800" : "bg-orange-50 border-orange-200 text-orange-800"} shadow-sm`}>
      {ok ? <CheckCircle2 size={18} className="text-teal-600" /> : <Activity size={18} className="text-orange-600" />}
      <span className="font-semibold">{ok ? "API Aktif" : "API Bekleniyor"}</span>
      {health?.sbert_available && (
        <>
          <span className="w-[1px] h-4 bg-current opacity-30 mx-1"></span>
          <strong className="font-bold">SBERT ✓</strong>
        </>
      )}
      {health?.spacy_available && (
        <>
          <span className="w-[1px] h-4 bg-current opacity-30 mx-1"></span>
          <strong className="font-bold">{health.ner_model_loaded ? `NER ✓` : "spaCy ✓"}</strong>
        </>
      )}
      {health?.knn_trained && (
        <>
          <span className="w-[1px] h-4 bg-current opacity-30 mx-1"></span>
          <strong className="font-bold">KNN ✓ ({health.knn_category_count} kat.)</strong>
        </>
      )}
    </div>
  );
}

function UploadBox({ icon, label, file, accept, onChange }) {
  return (
    <label className={`flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer transition-all ${file ? "border-teal-500 bg-white" : "border-gray-300 bg-white/40 hover:bg-white hover:border-teal-400"}`}>
      <input className="hidden" type="file" accept={accept} onChange={(event) => onChange(event.target.files?.[0] || null)} />
      <span className={`mb-2 ${file ? "text-teal-600" : "text-gray-400"}`}>{icon}</span>
      <span className="text-sm font-semibold text-gray-700 mb-1 text-center">{label}</span>
      <span className="text-xs text-teal-600 font-medium text-center break-all">{file?.name || "Dosya seç"}</span>
    </label>
  );
}

function ScorePanel({ result, file, performance }) {
  const percent = result?.score_percent ?? 0;
  const circumference = 2 * Math.PI * 46;
  const offset = circumference - (circumference * percent) / 100;

  return (
    <section className="glass-panel">
      <div className="flex items-center gap-2 mb-6">
        <Brain size={24} className="text-teal-700" />
        <h2 className="text-2xl font-bold text-gray-900">CV - İş İlanı Eşleşme Analizi</h2>
      </div>

      <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-6">
        <div className="relative w-32 h-32 shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" role="img" aria-label={`Skor ${percent}`}>
            <circle className="fill-none stroke-gray-100 stroke-[8px]" cx="60" cy="60" r="46" />
            <circle
              className="fill-none stroke-teal-600 stroke-[8px] stroke-linecap-round transition-all duration-1000 ease-out"
              cx="60"
              cy="60"
              r="46"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-3xl font-extrabold text-gray-900">
            {percent}
          </div>
        </div>
        <div className="flex-1 text-center md:text-left">
          <p className="text-xl font-medium text-gray-600 mb-4">{result?.verdict || (file ? `${file.name} - Sonuç bekleniyor...` : "CV bekleniyor...")}</p>
          <div className="flex flex-wrap justify-center md:justify-start gap-6">
            <Metric label="SBERT" value={result?.sbert_score} />
            <Metric label="TF-IDF" value={result?.tfidf_score} />
            <Metric label="Beceri" value={result?.skill_score} />
          </div>
          {/* KNN Tahmin Kategorisi — Ön hazırlık §6.3 */}
          {result?.knn_predicted_category && (
            <div className="mt-4 flex justify-center md:justify-start">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 border border-violet-200 text-violet-700">
                <Sparkles size={12} />
                KNN Tahmini: {result.knn_predicted_category}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Performans bilgisi — Ön hazırlık §10.3 */}
      {performance && (
        <div className="flex flex-wrap gap-4 mb-2 p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs text-gray-500">
          <span>⏱ <strong>{performance.processing_time_ms?.toFixed(0)} ms</strong> işlem süresi</span>
          {performance.memory_usage_mb && <span>💾 <strong>{performance.memory_usage_mb} MB</strong> bellek</span>}
        </div>
      )}

      <SkillCloud title="Ortak Beceriler" items={result?.common_skills || []} tone="match" />
      <SkillCloud title="Eksik Beceriler" items={result?.missing_skills || []} tone="missing" />
    </section>
  );
}

function Metric({ label, value }) {
  const number = Number(value);
  return (
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-gray-500 uppercase tracking-wider">{label}</span>
      <strong className="text-lg font-bold text-gray-900">{Number.isFinite(number) ? number.toFixed(3) : "-"}</strong>
    </div>
  );
}

function SkillCloud({ title, items, tone }) {
  return (
    <div className="mt-6 pt-6 border-t border-gray-100">
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {items.length ? (
          items.map((item) => (
            <span 
              className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full transition-colors ${tone === 'match' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-red-50 text-red-700 border border-red-200'}`} 
              key={item}
            >
              {item}
            </span>
          ))
        ) : (
          <span className="text-sm text-gray-400 italic">Bulunamadı</span>
        )}
      </div>
    </div>
  );
}

function RankingPanel({ rows, total, query, setQuery, progress, file, metrics, performance }) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;

  useEffect(() => {
    setCurrentPage(1);
  }, [rows]);

  const totalPages = Math.ceil(rows.length / pageSize) || 1;
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  
  const startIndex = (safePage - 1) * pageSize;
  const currentRows = rows.slice(startIndex, startIndex + pageSize);

  const handleDownloadCsv = () => {
    if (currentRows.length === 0) return;
    const headers = ["Aday", "Kategori", "Final", "SBERT", "TF-IDF", "Beceri", "Ortak beceriler"];
    const csvContent = [
      headers.join(","),
      ...currentRows.map(row => 
        [
          row.candidate_id, 
          row.category, 
          formatScore(row.final_score), 
          formatScore(row.sbert_score), 
          formatScore(row.tfidf_score), 
          formatScore(row.skill_score),
          `"${(row.common_skills || "").replace(/"/g, '""')}"`
        ].join(",")
      )
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `siralama_sayfa_${safePage}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="glass-panel" id="ranking-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <FileSpreadsheet size={24} className="text-teal-700" />
          <h2 className="text-2xl font-bold text-gray-900">Dataset Sıralaması</h2>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            className="glass-input pl-10 py-2 w-full"
            value={query} 
            onChange={(event) => setQuery(event.target.value)} 
            placeholder="Aday veya beceri ara..." 
          />
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
        <span className="text-sm font-semibold text-gray-500">
          {total ? `${file?.name ? `${file.name} içinde ` : ''}${total} CV arasından en iyi eşleşmeler` : (file ? `${file.name} - Sonuç bekleniyor...` : "Dataset bekleniyor")}
        </span>
        {total > 0 && (
          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors cursor-pointer" onClick={handleDownloadCsv}>
            <Download size={16} />
            <span>Sayfayı İndir</span>
          </button>
        )}
      </div>

      {/* nDCG@10 & Precision@K — Ön hazırlık §10.1 */}
      {metrics && !progress && (
        <div className="mb-6 p-4 rounded-xl border bg-gradient-to-r from-violet-50 to-indigo-50 border-violet-100">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 size={16} className="text-violet-600" />
            <span className="text-sm font-bold text-violet-800">Model Değerlendirme Metrikleri</span>
            {metrics.auto_detected && <span className="text-xs text-violet-500 ml-auto">Otomatik kategori: <strong>{metrics.target_category}</strong></span>}
          </div>
          <div className="flex flex-wrap gap-6">
            <div className="text-center">
              <div className="text-2xl font-extrabold text-violet-700">{metrics.ndcg_at_k?.toFixed(1)}%</div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">nDCG@{metrics.k}</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-extrabold text-indigo-700">{metrics.precision_at_k?.toFixed(1)}%</div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Precision@{metrics.k}</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-extrabold text-gray-700">{metrics.total_results}</div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Toplam CV</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-extrabold text-teal-700">{metrics.relevant_in_dataset}</div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Alakalı CV</div>
            </div>
          </div>
          {performance && (
            <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-violet-100 text-xs text-gray-500">
              <span>⏱ <strong>{performance.processing_time_s?.toFixed(1)}s</strong></span>
              {performance.resumes_per_second && <span>🚀 <strong>{performance.resumes_per_second} CV/s</strong></span>}
              {performance.estimated_100_cv_minutes && <span>📊 100 CV ≈ <strong>{performance.estimated_100_cv_minutes} dk</strong></span>}
              {performance.memory_usage_mb && <span>💾 <strong>{performance.memory_usage_mb} MB</strong></span>}
            </div>
          )}
        </div>
      )}

      {progress && (
        <div className="bg-gray-50/80 border border-gray-100 rounded-xl p-5 mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="flex items-center gap-2 text-teal-700 font-semibold">
              {(progress.step !== "İşlem İptal Edildi" && progress.step !== "Tamamlandı!") && <Loader2 className="spin" size={18} />}
              {progress.step}
            </span>
            <span className="font-bold text-gray-700">{progress.percentage}%</span>
          </div>
          <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-teal-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress.percentage}%` }}
            ></div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600 border-collapse">
          <thead>
            <tr className="border-b border-gray-200 text-gray-900">
              <th className="py-3 px-2 font-semibold">#</th>
              <th className="py-3 px-2 font-semibold">Aday</th>
              <th className="py-3 px-2 font-semibold">Kategori</th>
              <th className="py-3 px-2 font-semibold">Final</th>
              <th className="py-3 px-2 font-semibold">SBERT</th>
              <th className="py-3 px-2 font-semibold">TF-IDF</th>
              <th className="py-3 px-2 font-semibold">Beceri</th>
              <th className="py-3 px-2 font-semibold">Ortak Beceriler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {currentRows.map((row, index) => (
              <tr key={`${row.candidate_id}-${index}`} className="hover:bg-gray-50/50 transition-colors">
                <td className="py-3 px-2 font-medium text-gray-900">{startIndex + index + 1}</td>
                <td className="py-3 px-2">{row.candidate_id || "-"}</td>
                <td className="py-3 px-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                    {row.category || "-"}
                  </span>
                </td>
                <td className="py-3 px-2 font-bold text-teal-700">{formatScore(row.final_score)}</td>
                <td className="py-3 px-2">{formatScore(row.sbert_score)}</td>
                <td className="py-3 px-2">{formatScore(row.tfidf_score)}</td>
                <td className="py-3 px-2">{formatScore(row.skill_score)}</td>
                <td className="py-3 px-2 text-xs truncate max-w-[200px]" title={row.common_skills}>{row.common_skills || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {currentRows.length === 0 && !progress && (
          <div className="text-center py-12 text-gray-500">
            Kayıt bulunamadı.
          </div>
        )}
      </div>

      {total > 0 && !progress && (
        <div className="flex items-center justify-center gap-2 mt-6 pt-6 border-t border-gray-100">
          <button className="p-2 rounded hover:bg-gray-100 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed" onClick={() => setCurrentPage(1)} disabled={safePage === 1}>{"<<"}</button>
          <button className="p-2 rounded hover:bg-gray-100 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={safePage === 1}>{"<"}</button>
          <span className="text-sm font-medium text-gray-600 px-4">Sayfa {safePage} / {totalPages}</span>
          <button className="p-2 rounded hover:bg-gray-100 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={safePage === totalPages}>{">"}</button>
          <button className="p-2 rounded hover:bg-gray-100 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed" onClick={() => setCurrentPage(totalPages)} disabled={safePage === totalPages}>{">>"}</button>
        </div>
      )}
    </section>
  );
}

function formatScore(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(3) : "-";
}

function CustomDropdown({ selectedId, onSelect, customTemplates, onDeleteCustom }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  
  const allTemplates = useMemo(() => [...jobTemplates, ...datasetTemplates, ...customTemplates], [customTemplates]);
  const selectedTemplate = allTemplates.find(t => t.id === selectedId);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        className="glass-input flex items-center justify-between text-left cursor-pointer select-none"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{selectedTemplate ? selectedTemplate.title : "-- Boş Şablon (Kendin Yaz) --"}</span>
        <ChevronDown size={18} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl shadow-xl z-20 max-h-[300px] overflow-y-auto py-2 animate-fade-in">
          <div 
            className="px-4 py-2 hover:bg-teal-50 hover:text-teal-900 cursor-pointer font-medium text-sm text-gray-700 transition-colors"
            onClick={() => {
              onSelect("");
              setIsOpen(false);
            }}
          >
            -- Boş Şablon (Kendin Yaz) --
          </div>

          <div className="px-4 py-1 text-xs font-bold text-gray-400 uppercase tracking-widest mt-2 border-t border-gray-100 pt-2">
            Sistem Şablonları
          </div>
          {jobTemplates.map(job => (
            <div 
              key={job.id}
              className={`px-4 py-2 hover:bg-teal-50 hover:text-teal-900 cursor-pointer text-sm transition-colors ${selectedId === job.id ? 'bg-teal-50/50 text-teal-700 font-semibold' : 'text-gray-700'}`}
              onClick={() => {
                onSelect(job.id);
                setIsOpen(false);
              }}
            >
              {job.title}
            </div>
          ))}

          <div className="px-4 py-1 text-xs font-bold text-violet-500 uppercase tracking-widest mt-2 border-t border-gray-100 pt-2 flex items-center gap-1.5">
            <span>📁</span> Dataset Uyumlu Şablonlar
          </div>
          {datasetTemplates.map(job => (
            <div
              key={job.id}
              className={`px-4 py-2 hover:bg-violet-50 hover:text-violet-900 cursor-pointer text-sm transition-colors ${selectedId === job.id ? 'bg-violet-50/60 text-violet-700 font-semibold' : 'text-gray-700'}`}
              onClick={() => {
                onSelect(job.id);
                setIsOpen(false);
              }}
            >
              <span className="font-medium">{job.title.replace('📁 ', '')}</span>
              <span className="ml-2 text-xs text-violet-400 font-mono">{job.category}</span>
            </div>
          ))}

          {customTemplates.length > 0 && (
            <>
              <div className="px-4 py-1 text-xs font-bold text-gray-400 uppercase tracking-widest mt-2 border-t border-gray-100 pt-2">
                Sizin Ekledikleriniz
              </div>
              {customTemplates.map(job => (
                <div 
                  key={job.id}
                  className={`flex items-center justify-between px-4 py-1.5 hover:bg-teal-50 hover:text-teal-900 cursor-pointer text-sm transition-colors ${selectedId === job.id ? 'bg-teal-50/50 text-teal-700 font-semibold' : 'text-gray-700'}`}
                >
                  <span 
                    className="flex-1 py-1"
                    onClick={() => {
                      onSelect(job.id);
                      setIsOpen(false);
                    }}
                  >
                    {job.title}
                  </span>
                  <button
                    type="button"
                    className="p-1 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`"${job.title}" şablonunu silmek istediğinize emin misiniz?`)) {
                        onDeleteCustom(job.id);
                      }
                    }}
                    title="Şablonu Sil"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
