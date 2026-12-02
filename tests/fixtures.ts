import { validateSnapshot, type Snapshot } from '../lib/model';

/** Minimal hand-checkable snapshots for benchmark problems with independently known answers. */
export type Build = {
  name?:string; day?:number; seed?:number;
  products:{id:string;saleCents:number}[];
  warehouses:{id:string;capacity?:number;dailyCapacity?:number;active?:boolean}[];
  inventory?:{warehouseId:string;sku:string;quantity:number}[];
  suppliers?:{id:string;sku:string;quantity:number;leadDays:number;unitCents:number;reliability?:number}[];
  lanes:{id:string;from:string;to:string;days:number;capacity:number;unitCents:number;blocked?:boolean}[];
  orders:{id:string;sku:string;quantity:number;dueDay:number;priority?:'standard'|'high'|'critical';zone:string}[];
};

export function build(b:Build):Snapshot {
  return validateSnapshot({
    name:b.name??'Benchmark', day:b.day??0, seed:b.seed??1, currency:'USD',
    products:b.products.map(p=>({id:p.id,name:p.id,saleCents:p.saleCents})),
    warehouses:b.warehouses.map(w=>({id:w.id,name:w.id,capacity:w.capacity??100000,dailyCapacity:w.dailyCapacity??100000,active:w.active??true})),
    inventory:b.inventory??[],
    suppliers:(b.suppliers??[]).map(s=>({...s,name:s.id,reliability:s.reliability??0.95})),
    lanes:b.lanes.map(l=>({...l,blocked:l.blocked??false})),
    orders:b.orders.map(o=>({...o,priority:o.priority??'standard',fulfilled:0,allocations:[]})),
    incidents:[],
  });
}

/** B1 Transportation: cheapest lane is stock-limited, so the balance must take the dear lane. */
export const transportation = () => build({
  name:'B1 transportation',
  products:[{id:'P1',saleCents:10000}],
  warehouses:[{id:'W1',capacity:1000,dailyCapacity:1000},{id:'W2',capacity:1000,dailyCapacity:1000}],
  inventory:[{warehouseId:'W1',sku:'P1',quantity:60},{warehouseId:'W2',sku:'P1',quantity:60}],
  lanes:[{id:'L1',from:'W1',to:'Z1',days:1,capacity:40,unitCents:100},
         {id:'L2',from:'W2',to:'Z1',days:1,capacity:100,unitCents:300}],
  orders:[{id:'O1',sku:'P1',quantity:100,dueDay:5,zone:'Z1'}],
});

/** B2 Supplier allocation: cheap supplier is capacity-limited, dear supplier covers the rest. */
export const supplierAllocation = () => build({
  name:'B2 supplier allocation',
  products:[{id:'P1',saleCents:20000}],
  warehouses:[{id:'W1',capacity:1000,dailyCapacity:1000}],
  suppliers:[{id:'S1',sku:'P1',quantity:30,leadDays:0,unitCents:200},
             {id:'S2',sku:'P1',quantity:100,leadDays:0,unitCents:500}],
  lanes:[{id:'IN1',from:'S1',to:'W1',days:0,capacity:100,unitCents:0},
         {id:'IN2',from:'S2',to:'W1',days:0,capacity:100,unitCents:0},
         {id:'OUT',from:'W1',to:'Z1',days:1,capacity:100,unitCents:50}],
  orders:[{id:'O1',sku:'P1',quantity:50,dueDay:4,zone:'Z1'}],
});

/** B4 Routing small enough to enumerate every integer per-day departure combination. */
export const routingEnumerable = () => build({
  name:'B4 routing',
  products:[{id:'P1',saleCents:9000}],
  warehouses:[{id:'W1',capacity:1000,dailyCapacity:1000}],
  inventory:[{warehouseId:'W1',sku:'P1',quantity:5}],
  lanes:[{id:'LA',from:'W1',to:'Z1',days:1,capacity:2,unitCents:100},
         {id:'LB',from:'W1',to:'Z1',days:2,capacity:3,unitCents:60}],
  orders:[{id:'O1',sku:'P1',quantity:5,dueDay:3,zone:'Z1'}],
});

/** B6 Infeasible: a 100% service floor against stock that cannot cover demand. */
export const infeasible = () => build({
  name:'B6 infeasible',
  products:[{id:'P1',saleCents:10000}],
  warehouses:[{id:'W1',capacity:1000,dailyCapacity:1000}],
  inventory:[{warehouseId:'W1',sku:'P1',quantity:10}],
  lanes:[{id:'L1',from:'W1',to:'Z1',days:1,capacity:100,unitCents:100}],
  orders:[{id:'O1',sku:'P1',quantity:100,dueDay:5,zone:'Z1'}],
});

/** B5 Working capital: enough stock and capacity, but spend is the binding constraint. */
export const workingCapital = () => build({
  name:'B5 working capital',
  products:[{id:'P1',saleCents:10000}],
  warehouses:[{id:'W1',capacity:1000,dailyCapacity:1000}],
  inventory:[{warehouseId:'W1',sku:'P1',quantity:100}],
  lanes:[{id:'L1',from:'W1',to:'Z1',days:1,capacity:100,unitCents:250}],
  orders:[{id:'O1',sku:'P1',quantity:100,dueDay:5,zone:'Z1'}],
});

/** B7 Intermediate warehouse: the only route to the zone runs through a second site. */
export const transshipment = () => build({
  name:'B7 transshipment',
  products:[{id:'P1',saleCents:10000}],
  warehouses:[{id:'W1',capacity:1000,dailyCapacity:1000},{id:'W2',capacity:1000,dailyCapacity:1000}],
  inventory:[{warehouseId:'W1',sku:'P1',quantity:40}],
  lanes:[{id:'MOVE',from:'W1',to:'W2',days:1,capacity:50,unitCents:70},
         {id:'OUT',from:'W2',to:'Z1',days:1,capacity:50,unitCents:30}],
  orders:[{id:'O1',sku:'P1',quantity:40,dueDay:6,zone:'Z1'}],
});
