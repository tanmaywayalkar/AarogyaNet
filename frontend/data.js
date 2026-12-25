"use strict";
/* =========================================================
   CORE DATA: ALL 28 STATES & 8 UTs (36) + MAJOR CITIES
   ========================================================= */
const SE = [
  ["Jammu & Kashmir","JK",2,0,12.27],["Punjab","PB",1,1,27.7],["Himachal Pradesh","HP",2,1,6.9],["Uttarakhand","UK",3,1,10.1],
  ["Haryana","HR",1,2,25.4],["Delhi","DL",2,2,16.8],["Uttar Pradesh","UP",3,2,199.8],["Bihar","BR",4,2,104.1],
  ["Assam","AS",6,2,31.2],["Rajasthan","RJ",1,3,68.5],["Madhya Pradesh","MP",2,3,72.6],["Chhattisgarh","CG",3,3,25.5],
  ["Jharkhand","JH",4,3,33.0],["West Bengal","WB",5,3,91.3],["Gujarat","GJ",0,4,60.4],["Maharashtra","MH",2,4,112.4],
  ["Telangana","TG",3,4,35.0],["Odisha","OD",4,4,42.0],["Karnataka","KA",2,5,61.1],["Andhra Pradesh","AP",3,5,49.4],
  ["Kerala","KL",2,6,33.4],["Tamil Nadu","TN",3,6,72.1],
  /* Remaining 8 Indian States */
  ["Arunachal Pradesh","AR",7,1,1.38],["Goa","GA",1,5,1.46],["Manipur","MN",7,3,2.86],["Meghalaya","ML",6,3,2.97],
  ["Mizoram","MZ",7,4,1.10],["Nagaland","NL",7,2,1.98],["Sikkim","SK",5,1,0.61],["Tripura","TR",6,4,3.67],
  /* Remaining 6 Union Territories */
  ["Ladakh","LA",3,0,0.27],["Chandigarh","CH",1,0,1.06],["Dadra & Nagar Haveli and Daman & Diu","DN",1,4,0.59],
  ["Puducherry","PY",4,6,1.25],["Andaman & Nicobar Islands","AN",5,7,0.38],["Lakshadweep","LK",1,7,0.064]
];

/* Each entry: [capital, [[cityName, popMillions, [hospital1, hospital2, ...]], ...]] */
const SH = [
  ["Srinagar (summer) / Jammu (winter)",[
    ["Srinagar",1.27,["SKIMS Srinagar","SMHS Hospital Srinagar"]],
    ["Jammu",0.66,["GMC Jammu","AIIMS Jammu (Vijaypur)"]],
    ["Baramulla",0.17,["GMC Baramulla"]],
    ["Anantnag",0.16,["GMC Anantnag"]],
    ["Udhampur",0.11,["District Hospital Udhampur"]]
  ]],
  ["Chandigarh (shared with Haryana)",[
    ["Ludhiana",1.62,["Dayanand Medical College & Hospital","Civil Hospital Ludhiana"]],
    ["Amritsar",1.16,["GMC Amritsar"]],
    ["Chandigarh (hub)",1.06,["PGIMER Chandigarh"]],
    ["Jalandhar",0.87,["Civil Hospital Jalandhar"]],
    ["Patiala",0.45,["Rajindra Hospital Patiala"]],
    ["Bathinda",0.29,["AIIMS Bathinda"]],
    ["Mohali",0.18,["AIMS Mohali"]]
  ]],
  ["Shimla",[
    ["Shimla",0.17,["IGMC Shimla"]],
    ["Dharamshala / Kangra",0.06,["Dr. RPGMC Tanda"]],
    ["Solan",0.04,["Regional Hospital Solan"]],
    ["Mandi",0.03,["SLBSGMC Ner Chowk Mandi"]],
    ["Bilaspur",0.02,["AIIMS Bilaspur"]],
    ["Hamirpur",0.02,["Dr. RKGMC Hamirpur"]]
  ]],
  ["Dehradun",[
    ["Dehradun",0.71,["Doon Medical College Hospital"]],
    ["Haridwar",0.31,["District Hospital Haridwar"]],
    ["Roorkee",0.24,["Sub-District Hospital Roorkee"]],
    ["Haldwani",0.23,["Dr. Sushila Tiwari Govt Hospital"]],
    ["Rudrapur",0.15,["JLN District Hospital Rudrapur"]],
    ["Rishikesh",0.10,["AIIMS Rishikesh"]]
  ]],
  ["Chandigarh (shared with Punjab)",[
    ["Faridabad",1.41,["ESIC Medical College Hospital Faridabad"]],
    ["Gurugram",0.90,["Civil Hospital Gurugram"]],
    ["Panipat",0.44,["Civil Hospital Panipat"]],
    ["Rohtak",0.37,["PGIMS Rohtak"]],
    ["Hisar",0.31,["Civil Hospital Hisar"]],
    ["Karnal",0.30,["Kalpana Chawla GMC Karnal"]],
    ["Sonipat",0.29,["BPS GMC Khanpur"]],
    ["Ambala",0.21,["Civil Hospital Ambala"]]
  ]],
  ["New Delhi",[
    ["South Delhi",2.73,["AIIMS New Delhi","Safdarjung Hospital"]],
    ["West Delhi",2.54,["Deen Dayal Upadhyay Hospital"]],
    ["East Delhi",1.71,["GTB Hospital Dilshad Garden"]],
    ["Dwarka / SW Delhi",1.20,["Indira Gandhi Hospital Dwarka"]],
    ["Central / Old Delhi",1.00,["LNJP Hospital"]],
    ["North Delhi",0.89,["Hindu Rao Hospital","Dr. BSA Hospital"]],
    ["New Delhi",0.25,["Dr. RML Hospital"]]
  ]],
  ["Lucknow",[
    ["Kanpur",2.92,["GSVM Medical College (LLR Hospital)"]],
    ["Lucknow",2.90,["SGPGIMS Lucknow","KGMU Lucknow"]],
    ["Ghaziabad",2.36,["MMG District Hospital Ghaziabad"]],
    ["Agra",1.76,["SN Medical College Agra"]],
    ["Varanasi",1.43,["BHU Sir Sunderlal Hospital"]],
    ["Meerut",1.42,["LLRM Medical College Meerut"]],
    ["Prayagraj",1.21,["MLN Medical College (SRN Hospital)"]],
    ["Bareilly",0.98,["District Hospital Bareilly"]],
    ["Aligarh",0.91,["JNMC AMU Aligarh"]],
    ["Moradabad",0.89,["District Hospital Moradabad"]],
    ["Gorakhpur",0.69,["AIIMS Gorakhpur","BRD Medical College"]],
    ["Noida",0.64,["District Hospital Sector 39 Noida"]],
    ["Jhansi",0.55,["MLB Medical College Jhansi"]]
  ]],
  ["Patna",[
    ["Patna",2.05,["AIIMS Patna","PMCH Patna","NMCH Patna"]],
    ["Gaya",0.47,["ANMMCH Gaya"]],
    ["Bhagalpur",0.41,["JLNMCH Bhagalpur"]],
    ["Muzaffarpur",0.39,["SKMCH Muzaffarpur"]],
    ["Purnia",0.31,["GMCH Purnia"]],
    ["Darbhanga",0.30,["DMCH Darbhanga"]],
    ["Bihar Sharif",0.30,["Sadar Hospital Nalanda"]],
    ["Arrah",0.26,["Sadar Hospital Bhojpur"]],
    ["Begusarai",0.25,["Sadar Hospital Begusarai"]]
  ]],
  ["Dispur (Guwahati)",[
    ["Guwahati",0.97,["Gauhati Medical College","AIIMS Guwahati"]],
    ["Silchar",0.23,["Silchar Medical College"]],
    ["Dibrugarh",0.15,["Assam Medical College"]],
    ["Jorhat",0.15,["Jorhat Medical College"]],
    ["Nagaon",0.15,["Nagaon Medical College"]],
    ["Tezpur",0.10,["Tezpur Medical College"]],
    ["Barpeta",0.05,["Fakhruddin Ali Ahmed Medical College"]]
  ]],
  ["Jaipur",[
    ["Jaipur",3.05,["SMS Hospital Jaipur"]],
    ["Jodhpur",1.14,["AIIMS Jodhpur","MDM Hospital Jodhpur"]],
    ["Kota",1.00,["MBS Hospital Kota"]],
    ["Bikaner",0.64,["PBM Hospital Bikaner"]],
    ["Ajmer",0.55,["JLN Hospital Ajmer"]],
    ["Udaipur",0.47,["MB Govt Hospital Udaipur"]],
    ["Bhilwara",0.36,["MG Hospital Bhilwara"]],
    ["Alwar",0.34,["Rajeev Gandhi General Hospital"]]
  ]],
  ["Bhopal",[
    ["Indore",2.17,["MY Hospital Indore"]],
    ["Bhopal",1.88,["AIIMS Bhopal","Hamidia Hospital"]],
    ["Jabalpur",1.27,["NSCB Medical College Hospital"]],
    ["Gwalior",1.10,["JA Group of Hospitals (GRMC)"]],
    ["Ujjain",0.52,["Civil Hospital Ujjain"]],
    ["Sagar",0.37,["Bundelkhand Medical College"]],
    ["Satna",0.28,["District Hospital Satna"]],
    ["Rewa",0.24,["SGMH Rewa"]]
  ]],
  ["Raipur",[
    ["Raipur",1.12,["AIIMS Raipur","Dr. B.R. Ambedkar Hospital"]],
    ["Bhilai / Durg",1.06,["District Hospital Durg"]],
    ["Bilaspur",0.45,["CIMS Bilaspur"]],
    ["Korba",0.37,["GMC Korba"]],
    ["Rajnandgaon",0.16,["GMC Rajnandgaon"]],
    ["Jagdalpur",0.13,["GMC Jagdalpur"]]
  ]],
  ["Ranchi",[
    ["Jamshedpur",1.34,["MGM Medical College Hospital"]],
    ["Dhanbad",1.20,["SNMMCH Dhanbad"]],
    ["Ranchi",1.13,["RIMS Ranchi"]],
    ["Bokaro Steel City",0.56,["Sadar Hospital Bokaro"]],
    ["Deoghar",0.20,["AIIMS Deoghar"]],
    ["Hazaribagh",0.15,["Sheikh Bhikhari Medical College"]],
    ["Giridih",0.14,["Sadar Hospital Giridih"]]
  ]],
  ["Kolkata",[
    ["Kolkata",4.50,["SSKM Hospital","NRS Medical College","Medical College Kolkata"]],
    ["Asansol",1.24,["Asansol District Hospital"]],
    ["Howrah",1.07,["Howrah District Hospital"]],
    ["Siliguri",0.71,["North Bengal Medical College"]],
    ["Durgapur",0.58,["Durgapur Sub-Divisional Hospital"]],
    ["Bardhaman",0.35,["Burdwan Medical College"]],
    ["Kharagpur",0.29,["Kharagpur Sub-Divisional Hospital"]],
    ["Malda",0.22,["Malda Medical College"]],
    ["Kalyani",0.10,["AIIMS Kalyani"]]
  ]],
  ["Gandhinagar",[
    ["Ahmedabad",6.36,["Civil Hospital Ahmedabad","SVP Hospital"]],
    ["Surat",4.59,["New Civil Hospital Surat","SMIMER Hospital"]],
    ["Vadodara",1.82,["SSG Hospital Vadodara"]],
    ["Rajkot",1.39,["AIIMS Rajkot","PDU Civil Hospital"]],
    ["Bhavnagar",0.61,["Sir Takhtsinhji Hospital"]],
    ["Jamnagar",0.60,["Guru Gobind Singh Hospital"]],
    ["Junagadh",0.32,["GMERS Hospital Junagadh"]],
    ["Gandhinagar",0.29,["Civil Hospital Gandhinagar"]]
  ]],
  ["Mumbai",[
    ["Mumbai",12.44,["KEM Hospital","JJ Hospital","Sion Hospital"]],
    ["Pune",3.12,["Sassoon General Hospital"]],
    ["Nagpur",2.41,["AIIMS Nagpur","GMC Nagpur"]],
    ["Thane",1.84,["CSM Hospital Kalwa"]],
    ["Pimpri-Chinchwad",1.73,["YCM Hospital"]],
    ["Nashik",1.49,["District Civil Hospital Nashik"]],
    ["Chhatrapati Sambhajinagar",1.18,["GMC Aurangabad"]],
    ["Navi Mumbai",1.12,["NMMC General Hospital Vashi"]],
    ["Solapur",0.95,["Dr. V.M. GMC Solapur"]],
    ["Amravati",0.65,["District General Hospital Amravati"]],
    ["Kolhapur",0.55,["CPR Hospital Kolhapur"]]
  ]],
  ["Hyderabad",[
    ["Hyderabad",6.81,["Osmania General Hospital","Gandhi Hospital","NIMS Hyderabad"]],
    ["Warangal",0.81,["MGM Hospital Warangal"]],
    ["Nizamabad",0.31,["GGH Nizamabad"]],
    ["Karimnagar",0.30,["GGH Karimnagar"]],
    ["Khammam",0.26,["GGH Khammam"]],
    ["Ramagundam",0.24,["Area Hospital Ramagundam"]],
    ["Bibinagar",0.08,["AIIMS Bibinagar"]]
  ]],
  ["Bhubaneswar",[
    ["Bhubaneswar",0.88,["AIIMS Bhubaneswar","Capital Hospital"]],
    ["Cuttack",0.66,["SCB Medical College Hospital"]],
    ["Rourkela",0.55,["Rourkela Govt Hospital"]],
    ["Berhampur",0.36,["MKCG Medical College Hospital"]],
    ["Sambalpur",0.34,["VIMSAR Burla"]],
    ["Puri",0.20,["DHH Puri"]],
    ["Balasore",0.14,["Fakir Mohan Medical College"]]
  ]],
  ["Bengaluru",[
    ["Bengaluru",8.44,["Victoria Hospital","Bowring & Lady Curzon Hospital"]],
    ["Hubballi-Dharwad",0.94,["KIMS Hubballi"]],
    ["Mysuru",0.92,["K.R. Hospital Mysuru"]],
    ["Mangaluru",0.62,["Wenlock District Hospital"]],
    ["Belagavi",0.61,["BIMS Belagavi"]],
    ["Kalaburagi",0.54,["GIMS Kalaburagi"]],
    ["Davanagere",0.43,["Chigateri General Hospital"]],
    ["Ballari",0.41,["VIMS Ballari"]],
    ["Shivamogga",0.32,["McGann Teaching Hospital"]]
  ]],
  ["Amaravati",[
    ["Visakhapatnam",1.73,["King George Hospital (KGH)"]],
    ["Vijayawada",1.03,["GGH Vijayawada"]],
    ["Guntur",0.74,["GGH Guntur"]],
    ["Nellore",0.56,["GGH Nellore"]],
    ["Kurnool",0.48,["GGH Kurnool"]],
    ["Tirupati",0.37,["SVIMS Tirupati","Ruia Hospital"]],
    ["Rajahmundry",0.34,["GGH Rajahmundry"]],
    ["Kakinada",0.31,["GGH Kakinada"]],
    ["Mangalagiri / Amaravati",0.11,["AIIMS Mangalagiri"]]
  ]],
  ["Thiruvananthapuram",[
    ["Thiruvananthapuram",0.96,["GMC Thiruvananthapuram"]],
    ["Kochi / Ernakulam",0.68,["GMC Ernakulam"]],
    ["Kozhikode",0.61,["GMC Kozhikode"]],
    ["Kollam",0.39,["GMC Kollam"]],
    ["Thrissur",0.32,["GMC Thrissur"]],
    ["Alappuzha",0.24,["TD Medical College Alappuzha"]],
    ["Kannur",0.23,["GMC Kannur (Pariyaram)"]],
    ["Kottayam",0.14,["GMC Kottayam"]]
  ]],
  ["Chennai",[
    ["Chennai",4.65,["Rajiv Gandhi GGH","Stanley Medical College"]],
    ["Coimbatore",1.05,["Coimbatore Medical College Hospital"]],
    ["Madurai",1.02,["Government Rajaji Hospital"]],
    ["Tiruchirappalli",0.92,["MGM Govt Hospital Trichy"]],
    ["Tiruppur",0.88,["GMC Tiruppur"]],
    ["Salem",0.83,["GMKMCH Salem"]],
    ["Erode",0.50,["GMC Erode (Perundurai)"]],
    ["Vellore",0.48,["GMC Vellore"]],
    ["Tirunelveli",0.47,["Tirunelveli Medical College Hospital"]],
    ["Thoothukudi",0.41,["Thoothukudi Medical College Hospital"]]
  ]],
  /* 8 Additional States */
  ["Itanagar",[
    ["Itanagar / Naharlagun",0.12,["TRIHMS Naharlagun"]],
    ["Pasighat",0.03,["Bakin Pertin General Hospital"]],
    ["Tawang",0.015,["Khandro Drowa Sangmo District Hospital"]],
    ["Ziro",0.014,["Gyati Takka General Hospital"]],
    ["Tezu",0.018,["Zonal General Hospital Tezu"]]
  ]],
  ["Panaji",[
    ["Panaji",0.11,["Goa Medical College Bambolim"]],
    ["Margao",0.10,["South Goa District Hospital"]],
    ["Vasco da Gama",0.10,["Sub-District Hospital Chicalim"]],
    ["Mapusa",0.05,["North Goa District Hospital"]],
    ["Ponda",0.03,["Sub-District Hospital Ponda"]]
  ]],
  ["Imphal",[
    ["Imphal",0.42,["RIMS Imphal","JNIMS Imphal"]],
    ["Churachandpur",0.06,["District Hospital Churachandpur"]],
    ["Thoubal",0.05,["District Hospital Thoubal"]],
    ["Bishnupur",0.03,["District Hospital Bishnupur"]],
    ["Ukhrul",0.025,["District Hospital Ukhrul"]]
  ]],
  ["Shillong",[
    ["Shillong",0.35,["NEIGRIHMS Shillong","Civil Hospital Shillong"]],
    ["Tura",0.08,["Tura Civil Hospital"]],
    ["Jowai",0.03,["Jowai Civil Hospital"]],
    ["Nongstoin",0.02,["Nongstoin Civil Hospital"]],
    ["Williamnagar",0.02,["Williamnagar Civil Hospital"]]
  ]],
  ["Aizawl",[
    ["Aizawl",0.29,["Civil Hospital Aizawl","Zoram Medical College"]],
    ["Lunglei",0.06,["Civil Hospital Lunglei"]],
    ["Champhai",0.035,["District Hospital Champhai"]],
    ["Saiha",0.025,["District Hospital Saiha"]],
    ["Kolasib",0.025,["District Hospital Kolasib"]]
  ]],
  ["Kohima",[
    ["Dimapur",0.12,["District Hospital Dimapur"]],
    ["Kohima",0.10,["Naga Hospital Authority Kohima"]],
    ["Mokokchung",0.036,["Imkongliba Memorial District Hospital"]],
    ["Tuensang",0.037,["District Hospital Tuensang"]],
    ["Wokha",0.035,["Dr. Motsuo Memorial District Hospital"]]
  ]],
  ["Gangtok",[
    ["Gangtok",0.10,["STNM Hospital Gangtok"]],
    ["Namchi",0.02,["District Hospital Namchi"]],
    ["Gyalshing",0.01,["District Hospital Gyalshing"]],
    ["Mangan",0.008,["District Hospital Mangan"]],
    ["Singtam",0.015,["Singtam District Hospital"]]
  ]],
  ["Agartala",[
    ["Agartala",0.40,["AGMC & GBP Hospital","IGM Hospital Agartala"]],
    ["Udaipur",0.035,["Gomati District Hospital"]],
    ["Dharmanagar",0.045,["North Tripura District Hospital"]],
    ["Kailashahar",0.025,["Unakoti District Hospital"]],
    ["Ambassa",0.02,["Dhalai District Hospital"]]
  ]],
  /* 6 Additional Union Territories */
  ["Leh",[
    ["Leh",0.035,["SNM Hospital Leh"]],
    ["Kargil",0.018,["District Hospital Kargil"]]
  ]],
  ["Chandigarh",[
    ["Chandigarh",1.06,["PGIMER Chandigarh","GMCH Sector 32","GMSH Sector 16"]]
  ]],
  ["Daman",[
    ["Silvassa",0.10,["Shri Vinoba Bhave Civil Hospital"]],
    ["Daman",0.05,["Government Hospital Marwad"]],
    ["Diu",0.025,["Government Hospital Diu"]]
  ]],
  ["Puducherry",[
    ["Puducherry",0.65,["JIPMER Puducherry","IGMCRI Puducherry"]],
    ["Karaikal",0.09,["General Hospital Karaikal"]],
    ["Yanam",0.05,["General Hospital Yanam"]],
    ["Mahe",0.04,["General Hospital Mahe"]]
  ]],
  ["Sri Vijaya Puram (Port Blair)",[
    ["Sri Vijaya Puram (Port Blair)",0.11,["GB Pant Hospital"]],
    ["Diglipur",0.02,["CHC Diglipur"]],
    ["Car Nicobar",0.01,["BJR Hospital Car Nicobar"]]
  ]],
  ["Kavaratti",[
    ["Kavaratti",0.012,["IG Hospital Kavaratti"]],
    ["Agatti",0.008,["CHC Agatti"]],
    ["Minicoy",0.010,["Government Hospital Minicoy"]]
  ]]
];

const TOTAL_CITIES = SH.reduce((s, st) => s + st[1].length, 0);
const ALL_CITIES = [];
SH.forEach((st, a) => {
  const totPop = st[1].reduce((s, c) => s + c[1], 0) || 1;
  st[1].forEach((c, ci) => ALL_CITIES.push({ a, ci, state: SE[a][0], code: SE[a][1], city: c[0], pop: c[1], share: c[1] / totPop, hosps: c[2] }));
});

const IND = ["Symptom reports (S)", "Hospital cases (P)", "Lab results (L)"];
const WT = [0.4, 0.35, 0.25];
const COL = ["#f97316", "#2563eb", "#10b981"];
const N = SE.length, W = 12;
const REG = [0,0,0,0,0,0,1,2,5,0,1,1,2,2,3,3,4,2,4,4,4,4, 5,3,5,5,5,5,5,5, 0,0,3,4,6,6];
const RN = ["North","Central","East","West","South","Northeast","Islands"];
const LC = ["#059669","#f59e0b","#ea580c","#dc2626"];
const LN = ["Low","Watch","Elevated","High"];
const NB = SE.map((s, a) => SE.map((_, b) => b).filter(b => b !== a && Math.abs(SE[b][2] - s[2]) <= 1 && Math.abs(SE[b][3] - s[3]) <= 1));

/* Clean baseline (W1-W8 normal), spikes kick in cleanly from W9 (index 8) onward */
const ANOM = { 7:[0.22,[0,2,1],7], 12:[0.16,[0,2,1],7], 13:[0.13,[0,2,1],7] };
const ANOM2 = {
  6:[0.30,[0,2,1],7], 7:[0.32,[0,2,1],7], 13:[0.26,[0,2,1],7],
  5:[0.29,[0,2,1],7], 15:[0.28,[0,2,1],7], 21:[0.24,[0,2,1],8],
  18:[0.24,[0,2,1],8], 14:[0.26,[0,2,1],8], 8:[0.22,[0,2,1],8],
  17:[0.23,[0,2,1],8], 9:[0.22,[0,2,1],8]
};
