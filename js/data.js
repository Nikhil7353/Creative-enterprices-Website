// The starting content of the site. Changes made on the admin page (/admin) are kept separately and laid over this file.
// Without the admin page, change a price or a spec by editing the line for that product.
// price: null shows "Ask for price". Photos are img/p/<id>.webp, with a trimmed copy for cards in img/c/<id>.webp.
// photo: true marks a real photo (not a cut-out on white), so it fills its card
const RANGES = [
  ['platform', 'Platform trolleys', 'foldable-platform-trolley'],
  ['handling', 'Material handling', 'ms-material-handling-trolley'],
  ['mesh', 'Wire mesh and cage', 'color-coated-wire-mesh-trolley'],
  ['cylinder', 'Gas cylinder trolleys', 'ms-double-gas-cylinder-trolley'],
  ['tool', 'Tool trolleys', 'ms-tool-trolley'],
  ['shoe', 'Shoe racks', 'shoe-rack-for-home'],
  ['more', 'Hospital, school and site', 'ss-school-bench'],
];
const PRODUCTS = [
  { id: 'foldable-platform-trolley', photo: true, range: 'platform', name: 'Foldable platform trolley', price: 4500, text: 'Folds flat to store. For warehouses, factories, shops and retail floors.', spec: { 'Load capacity': '300 kg', Platform: '600 × 900 mm', Material: 'Mild steel', Wheels: '4, PU/TPR', Finish: 'Powder coated' } },
  { id: 'flat-top-platform-trolley', photo: true, range: 'platform', name: 'Flat top platform trolley', price: 13000, text: 'For heavy and oversized material on the factory floor.', spec: { 'Load capacity': '1000 kg', Platform: '800 × 1200 mm', Material: 'Stainless steel', Handle: 'Fixed', Wheels: '4, heavy duty', Finish: 'Corrosion resistant' } },
  { id: 'double-handle-platform-trolley', range: 'platform', name: 'Double handle platform trolley', price: 8000, text: 'A handle at each end, so it can be pushed from either side in a busy aisle.', spec: { 'Load capacity': '500 kg', Platform: '700 × 1000 mm', Material: 'Mild steel', Wheels: '4, heavy duty', Finish: 'Powder coated' } },
  { id: 'unfoldable-platform-trolley', range: 'platform', name: 'Fixed handle platform trolley', price: 4500, text: 'A rigid mild steel build for constant daily use.', spec: { 'Load capacity': '300 kg', Platform: '600 × 900 mm', Material: 'Mild steel', Model: 'CE-PTM002', Wheels: '4' } },
  { id: 'hand-truck-platform-trolley', range: 'platform', name: 'Hand truck platform trolley', price: null, text: 'Smooth movement for warehouses, factories and shops.', spec: { Platform: '600 × 900 mm', Material: 'Mild steel', Model: 'CE-PTM003', Wheels: '4' } },
  { id: 'mild-steel-platform-trolley', photo: true, range: 'platform', name: 'Mild steel platform trolley', price: 5000, text: 'A cost-effective trolley for general material handling.', spec: { Material: 'Mild steel', Model: 'CE-PTM005', Wheels: '4', Finish: 'Powder coated' } },
  { id: 'ms-material-handling-trolley', range: 'handling', name: 'MS material handling trolley', price: null, text: 'Three shelves on a mild steel frame, for industrial use.', spec: { Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'material-handling-trolleys-generic', range: 'handling', name: 'Material handling trolley', price: null, text: 'Built to order for factory and warehouse work.', spec: { Material: 'Mild steel', Wheels: 'Swivel', Build: 'Customisable' } },
  { id: 'material-handling-table-trolley', range: 'handling', name: 'Material handling table trolley', price: 9000, text: 'Makes lifting and moving tools and material simpler.', spec: { 'Load capacity': '50 to 100 kg', Material: 'Mild steel', Model: 'CE-TTM004', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'color-coated-material-handling-trolley', range: 'handling', name: 'Colour coated handling trolley', price: 8000, text: 'Coated against rust for a longer working life.', spec: { 'Load capacity': '80 to 100 kg', Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'heavy-duty-sack-trolley', range: 'handling', name: 'Heavy duty sack trolley', price: null, text: 'Two-wheeled truck for sacks, cartons and bulky loads.', spec: { Material: 'Mild steel', Width: '500 mm', Wheels: '2' } },
  { id: 'creative-enterprise-table-trolley', range: 'handling', name: 'Table trolley', price: null, text: 'A sturdy steel table on wheels for industrial floors.', spec: { Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'stair-climbing-trolley', range: 'handling', name: 'Stair climbing trolley', price: 7000, text: 'Tri-wheel sets carry a load up and down stairs.', spec: { 'Load capacity': '100 kg', Material: 'Mild steel', Wheels: '6' } },
  { id: 'drum-trolley', photo: true, range: 'handling', name: 'Drum trolley', price: 6500, text: 'Safe, one-person handling of heavy drums.', spec: { 'Load capacity': '100 kg', Material: 'Mild steel', Wheels: '3' } },
  { id: 'heavy-duty-trolley', range: 'mesh', name: 'Heavy duty wire mesh trolley', price: 25000, text: 'Stores and moves material while keeping it in plain sight.', spec: { 'Load capacity': '500 to 1000 kg', Size: '1200 × 900 × 600', Material: 'Mild steel', Wheels: '4' } },
  { id: 'wire-mesh-cage-trolley', range: 'mesh', name: 'Wire mesh cage trolley', price: 10000, text: 'Four closed sides for secure, organised storage.', spec: { 'Load capacity': '100 kg', Material: 'Mild steel', Model: 'CE-WMTM002', Wheels: '4', Finish: 'Colour coated or polished' } },
  { id: 'ms-wire-mesh-trolley', range: 'mesh', name: 'MS wire mesh trolley', price: 8000, text: 'Strong mild steel basket for organised handling.', spec: { Material: 'Mild steel', Model: 'CE-WMTM007', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'wire-mesh-trolley-generic', range: 'mesh', name: 'Wire mesh trolley', price: 10000, text: 'Keeps stock organised and easy to move.', spec: { 'Load capacity': '80 to 90 kg', Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated or polished' } },
  { id: 'color-coated-wire-mesh-trolley', range: 'mesh', name: 'Colour coated wire mesh trolley', price: 15000, text: 'Shelved mesh trolley with a rust-resistant coating.', spec: { Material: 'Mild steel', Model: 'CE-WMTM001', Wheels: '4', Finish: 'Colour coated or polished' } },
  { id: 'oxygen-cylinder-trolley', range: 'cylinder', name: 'Oxygen cylinder trolley', price: 4500, text: 'Safe, smooth movement of medical gas cylinders.', spec: { Material: 'Mild steel', Use: 'Medical gas' } },
  { id: 'single-gas-cylinder-trolley', range: 'cylinder', name: 'Single gas cylinder trolley', price: 4500, text: 'One cylinder, held upright and moved by one person.', spec: { 'Load capacity': '50 kg', Cylinders: '1', Material: 'Mild steel', Wheels: '3', Finish: 'Colour coated' } },
  { id: 'double-gas-cylinder-trolley-oxygen-lpg', photo: true, range: 'cylinder', name: 'Double cylinder trolley, oxygen and LPG', price: 5500, text: 'Carries an oxygen and an LPG cylinder together.', spec: { 'Load capacity': '200 to 500 kg', Cylinders: '2', Material: 'Mild steel', Wheels: '10 in rubber, 4 in braked' } },
  { id: 'double-gas-cylinder-trolley', range: 'cylinder', name: 'Double gas cylinder trolley', price: 5000, text: 'Effortless handling of O₂ and LPG cylinders.', spec: { 'Load capacity': '80 kg', Cylinders: '2', Material: 'Mild steel', Model: 'CE-DCTM002', Wheels: '2', Finish: 'Colour coated' } },
  { id: 'ms-double-gas-cylinder-trolley', range: 'cylinder', name: 'MS double gas cylinder trolley', price: 4000, text: 'Two cylinders, chained in place on a mild steel frame.', spec: { 'Load capacity': '50 kg', Cylinders: '2', Material: 'Mild steel', Wheels: '2', Finish: 'Colour coated' } },
  { id: 'industrial-cylinder-trolley', photo: true, range: 'cylinder', name: 'Industrial cylinder trolley', price: 4500, text: 'For heavy cylinders in plants and hospitals. Custom design available.', spec: { Weight: '18 to 19 kg', Material: 'Mild steel', Wheels: '3 or 4', Finish: 'Powder coated, any colour' } },
  { id: 'stair-climbing-cylinder-trolley', photo: true, range: 'cylinder', name: 'Stair climbing cylinder trolley', price: 7500, text: 'Tri-wheel sets take a cylinder up and down stairs.', spec: { 'Load capacity': '100 kg', Material: 'Mild steel', Wheels: '6' } },
  { id: 'ms-tool-trolley', range: 'tool', name: 'MS tool trolley', price: 20000, text: 'A full chest of drawers for heavy workshop use.', spec: { 'Load capacity': '100 kg', Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'industrial-tool-trolley', range: 'tool', name: 'Industrial tool trolley', price: 8000, text: 'Organised tool storage that moves with the job.', spec: { 'Load capacity': '450 kg', Length: '900 mm', Material: 'Mild steel', Model: 'CE-TTM002', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'automobile-tool-trolley', range: 'tool', name: 'Automobile tool trolley', price: 10000, text: 'Stores and moves heavy tools around the garage.', spec: { 'Load capacity': '50 kg', Drawers: '2', Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'tool-storage-trolley', range: 'tool', name: 'Tool storage trolley', price: 12000, text: 'Organised tool management on smooth wheels.', spec: { Drawers: '4', Size: 'Customised' } },
  { id: 'shoe-rack-for-home', range: 'shoe', name: 'Shoe rack for home', price: 5499, text: 'Slim, wall mounted and lockable, with four tilt-out shelves.', spec: { Shelves: '4', Size: '510 W × 130 D × 1470 H mm', Material: 'Mild steel', Mount: 'Wall', Lock: 'Lock and key' } },
  { id: 'metal-shoes-rack', range: 'shoe', name: 'Metal shoe rack', price: 4899, text: 'Rust-resistant coating on a strong metal body.', spec: { Shelves: '3', Size: '510 W × 130 D × 1110 H mm', Material: 'Mild steel', Mount: 'Floor or wall', Finish: 'Powder coated' } },
  { id: '9-pair-shoe-rack', range: 'shoe', name: '9 pair shoe rack', price: 5799, text: 'Compact and durable for everyday home use.', spec: { Capacity: '9 pairs', Shelves: '3', Material: 'Mild steel', Mount: 'Floor or wall', Finish: 'Powder coated' } },
  { id: '12-pair-shoe-rack', range: 'shoe', name: '12 pair shoe rack', price: 6899, text: 'Four wide shelves for a family entryway.', spec: { Capacity: '12 pairs', Shelves: '4', Size: '710 W × 130 D × 1470 H mm', Material: 'Mild steel', Mount: 'Floor or wall', Finish: 'Powder coated' } },
  { id: '12-pairs-double-dacker', range: 'shoe', name: '12 pair double decker', price: 6499, text: 'Two rows on each shelf, so it stays narrow.', spec: { Capacity: '12 pairs', Shelves: '3', Size: '510 W × 180 D × 1110 H mm', Material: 'Mild steel', Mount: 'Floor or wall', Finish: 'Powder coated' } },
  { id: '18-pair-shoe-rack', range: 'shoe', name: '18 pair double decker', price: 6699, text: 'The most pairs in the range, on three shelves.', spec: { Capacity: '18 pairs', Shelves: '3', Size: '760 W × 180 D × 1110 H mm', Material: 'Mild steel', Mount: 'Floor or wall', Finish: 'Powder coated' } },
  { id: 'wall-mount-metal-shoe-rak', range: 'shoe', name: 'Wall mount metal shoe rack', price: null, text: 'Off the floor and ready assembled.', spec: { Shelves: '4', Material: 'Mild steel', Mount: 'Wall', Finish: 'Powder coated' } },
  { id: '3-pair-wall-mounted-shoe-rack', range: 'shoe', name: '3 pair wall mounted shoe rack', price: null, text: 'For small homes and entryways.', spec: { Shelves: '3', Size: '30 W × 6 D × 44 H in', Material: 'Mild steel', Mount: 'Wall', Finish: 'Powder coated' } },
  { id: 'ss-school-bench', range: 'more', name: 'SS school bench', price: 2700, text: 'Bench and desk in one, made for daily classroom use.', spec: { Seats: '3', Material: 'Stainless steel', Finish: 'Polished' } },
  { id: 'hospital-medicine-trolley', photo: true, range: 'more', name: 'Hospital medicine trolley', price: 7000, text: 'Hygienic, easy-clean steel with guard rails.', spec: { Drawers: '3', Material: 'Stainless steel', Wheels: 'Lockable castors' } },
  { id: 'lts-co-metal-crash-cart-trolley', photo: true, range: 'more', name: 'Metal crash cart trolley', price: 12000, text: 'Keeps emergency medical supplies organised and close.', spec: { Drawers: '6', Material: 'Stainless steel', Wheels: '4' } },
  { id: 'garbage-collection-trolley', photo: true, range: 'more', name: 'Garbage collection trolley', price: 25000, text: 'Waste handling for societies and industrial areas.', spec: { 'Load capacity': '100 to 150 kg', Material: 'Mild steel', Model: 'CE-WCTM006', Finish: 'Colour coated' } },
  { id: 'garbage-trolley-without-bin', range: 'more', name: 'Garbage trolley without bin', price: 9000, text: 'Open frame trolley for moving waste.', spec: { 'Load capacity': '300 kg', Size: '1500 × 1000 × 800', Material: 'Mild steel', Wheels: '4', Finish: 'Colour coated' } },
  { id: 'office-work-station', photo: true, range: 'more', name: 'Industrial workstation', price: 15000, text: 'A productive bench for assembly, packing or office work.', spec: { Material: 'Mild steel', Delivery: '4 days after PO' } },
  { id: 'material-handling-pallet', photo: true, range: 'more', name: 'Material handling pallet', price: 10000, text: 'Heavy-duty steel pallet for warehouses.', spec: { 'Load capacity': '2 ton', Material: 'Mild steel', Model: 'CE-WMTM004', Colour: 'Blue' } },
  { id: 'heavy-material-storage-pallet', range: 'more', name: 'Heavy material storage pallet', price: 10000, text: 'Holds high loads with complete stability.', spec: { 'Load capacity': '1500 kg', Size: 'Customised' } },
];

// mark: the words the marker pen draws over. see: the range the link opens
const REVIEWS = [
  { name: 'Anushka', text: 'Amazing experience! The foldable platform trolley is lightweight yet very sturdy. Truly a reliable supplier in Pune with quick response and smooth delivery.', mark: 'lightweight yet very sturdy', see: 'platform', img: 'img/r/1.webp', photo: true },
  { name: 'Patil Jaya', text: 'Very impressed with the industrial cage trolley quality. Strong, durable, and perfect for warehouse work. One of the best dealers in Pune.', mark: 'Strong, durable, and perfect for warehouse work', see: 'mesh', img: 'img/r/2.webp' },
  { name: 'Abhijeet', text: 'Top-class quality! The tool trolley is well-designed and heavy-duty. Highly recommended for workshops. Super-fast delivery and great customer support.', mark: 'well-designed and heavy-duty', see: 'tool', img: 'img/r/3.webp' },
  { name: 'Prasad N. Sambarekar', text: 'The stainless steel trolley is premium quality, rust-free, and durable. Definitely one of the most reliable manufacturers in Pune.', mark: 'premium quality, rust-free, and durable', see: 'platform', img: 'img/r/4.webp', photo: true },
  { name: 'Akash', text: 'Great product quality! The wall-mounted shoe rack fits perfectly in my home. Truly the best Shoe Rack Manufacturer in Pune — excellent support.', mark: 'fits perfectly in my home', see: 'shoe', img: 'img/r/5.webp' },
];
const QUESTIONS = [
  { q: 'Do you deliver across Pune and Pimpri Chinchwad?', a: 'Yes. We deliver to Chikhali, Bhosari, Moshi, Talawade, Nigdi, Chinchwad, Pimpri, Chakan, Talegaon, Wakad and Hinjewadi, and across Maharashtra.' },
  { q: 'Can you make a customised trolley?', a: 'Yes. We manufacture to your size, load capacity and design. Send us the requirement and we will quote for it.' },
  { q: 'Which platform trolleys do you make?', a: 'Foldable, fixed handle, double handle, flat top and heavy duty platform trolleys, for factories, warehouses and workshops.' },
  { q: 'Can I buy a shoe rack for my home directly from you?', a: 'Yes. We sell metal and wall mounted shoe racks direct to homes, offices and shops across PCMC and Maharashtra.' },
  { q: 'Do you supply cylinder trolleys to hospitals?', a: 'Yes. We make oxygen, single and double gas cylinder trolleys for hospitals, clinics and industrial customers.' },
];
// Business details. phone and whatsapp: country code and number, digits only. whatsapp: '' uses the phone number
// closed: days of the week, 0 is Sunday. Empty text hides that line on the website
const INFO = {
  person: '', role: '', phone: '918530442227', phone2: '', whatsapp: '', email: 'creativeenterprises1992@gmail.com',
  address: 'Gat No. 1323/1, Matruchaya Building, Zenda Chowk, Kudalwadi, Chikhali, Pune 411062, Maharashtra', map: '18.67753,73.79987',
  open: '09:00', close: '17:30', closed: [4],
  facebook: 'https://www.facebook.com/people/Creative-Enterprises/100066866160141/', instagram: 'https://www.instagram.com/creativenterprisesindia2025/', linkedin: 'https://www.linkedin.com/in/creative-enterprises-2a770b16b/', youtube: '',
  gst: '27BKQPP0760H1ZT', payment: 'Cash, credit card, cheque, DD, online',
  about: [
    'Creative Enterprises was established in 2015 and makes a wide range of material handling equipment from its unit in Chikhali: platform, wire mesh, cylinder, tool and garbage trolleys, storage carts, workstations and metal shoe racks.',
    'Customers come to us for a fine finish, durable builds, competitive pricing and delivery on time.',
  ],
};
const NOTICE = ''; // one line above the header on every page
const LIVE = false; // true when the admin page's server sends this file
