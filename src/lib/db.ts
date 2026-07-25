// Server-side in-memory Database for Drop Day

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  originalStock: number;
  currentStock: number;
  status: "live" | "upcoming" | "sold_out";
  dropTime: number; // UTC timestamp
  watchers: number;
  category: string;
}

export interface Hold {
  id: string;
  productId: string;
  quantity: number;
  expiresAt: number; // UTC timestamp
  sessionId: string;
}

export interface Order {
  id: string;
  items: {
    productId: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  total: number;
  createdAt: number;
}

class Database {
  private products: Product[] = [];
  private holds: Hold[] = [];
  private orders: Order[] = [];
  private simulationIntervalStarted: boolean = false;

  constructor() {
    this.initializeData();
    this.startSimulationLoop();
  }

  private initializeData() {
    const now = Date.now();

    this.products = [
      {
        id: "prod-1",
        name: "Cyber-Viper Mech Jacket",
        description: "Limited-run insulated techwear shell with neon-reactive piping and heavy hardware.",
        price: 189,
        image: "jacket",
        originalStock: 25,
        currentStock: 4,
        status: "live",
        dropTime: now - 5 * 60000, // 5 mins ago
        watchers: 142,
        category: "Apparel"
      },
      {
        id: "prod-2",
        name: "Krypton Mechanical Keyboard",
        description: "65% layout, hot-swappable tactile switches, and anodized aluminum space-gray case.",
        price: 245,
        image: "keyboard",
        originalStock: 15,
        currentStock: 3,
        status: "live",
        dropTime: now - 2 * 60000, // 2 mins ago
        watchers: 284,
        category: "Hardware"
      },
      {
        id: "prod-3",
        name: "Hyperion Artisan Keycap",
        description: "Hand-cast resin keycap containing a detailed miniature astronaut in a nebula shell.",
        price: 65,
        image: "keycap",
        originalStock: 8,
        currentStock: 0,
        status: "sold_out",
        dropTime: now - 30 * 60000, // 30 mins ago
        watchers: 95,
        category: "Hardware"
      },
      {
        id: "prod-4",
        name: "Aether Sound Pods (Gen 2)",
        description: "Active noise cancelling ear buds with custom tuned 12mm drivers and 30hr battery case.",
        price: 129,
        image: "pods",
        originalStock: 40,
        currentStock: 40,
        status: "upcoming",
        dropTime: now + 35 * 1000, // drops in 35 seconds!
        watchers: 310,
        category: "Audio"
      },
      {
        id: "prod-5",
        name: "Neo-Tokyo Canvas Print (1/50)",
        description: "Numbered edition premium matte print of the iconic neon alleyway digital painting.",
        price: 110,
        image: "print",
        originalStock: 50,
        currentStock: 50,
        status: "upcoming",
        dropTime: now + 90 * 1000, // drops in 90 seconds
        watchers: 185,
        category: "Art"
      },
      {
        id: "prod-6",
        name: "Zenith GMT Automatic Watch",
        description: "Sleek tactical steel casing with mechanical movement, calendar, and glowing indexes.",
        price: 520,
        image: "watch",
        originalStock: 10,
        currentStock: 10,
        status: "upcoming",
        dropTime: now + 180 * 1000, // drops in 3 minutes
        watchers: 420,
        category: "Watches"
      },
      {
        id: "prod-7",
        name: "Titanium Cyber-Tool Multitool",
        description: "Pocket-sized titanium tool featuring 12 magnetic driver bits, pry bar, and package opener.",
        price: 89,
        image: "multitool",
        originalStock: 100,
        currentStock: 100,
        status: "upcoming",
        dropTime: now + 300 * 1000, // drops in 5 minutes
        watchers: 94,
        category: "Gear"
      },
      {
        id: "prod-8",
        name: "Onyx Matte Coffee Flask",
        description: "Double-walled steel tumbler with leakproof magnetic lid. Keeps drinks piping hot for 12 hours.",
        price: 45,
        image: "flask",
        originalStock: 150,
        currentStock: 142,
        status: "live",
        dropTime: now - 1 * 60000, // 1 min ago
        watchers: 72,
        category: "Gear"
      },
      {
        id: "prod-9",
        name: "Glitch-Art desk mat",
        description: "Stitched-edge micro-texture gaming surface with anti-slip rubber backing. 900x400mm.",
        price: 39,
        image: "deskmat",
        originalStock: 30,
        currentStock: 0,
        status: "sold_out",
        dropTime: now - 15 * 60000,
        watchers: 54,
        category: "Hardware"
      },
      {
        id: "prod-10",
        name: "Vector Frame Sunglasses",
        description: "Polarized futuristic eyewear with zero-bezel shield lens and metal frame inserts.",
        price: 155,
        image: "sunglasses",
        originalStock: 25,
        currentStock: 25,
        status: "upcoming",
        dropTime: now + 600 * 1000, // drops in 10 minutes
        watchers: 158,
        category: "Apparel"
      }
    ];
  }

  public cleanupExpiredHolds() {
    const now = Date.now();
    const expired = this.holds.filter(h => h.expiresAt <= now);
    
    if (expired.length > 0) {
      expired.forEach(hold => {
        const prod = this.products.find(p => p.id === hold.productId);
        if (prod) {
          prod.currentStock += hold.quantity;
          if (prod.currentStock > 0 && prod.status === "sold_out") {
            prod.status = "live";
          }
        }
      });
      this.holds = this.holds.filter(h => h.expiresAt > now);
    }

    this.products.forEach(p => {
      if (p.status === "upcoming" && p.dropTime <= now) {
        p.status = p.currentStock > 0 ? "live" : "sold_out";
      }
      if (p.status === "live" && p.currentStock <= 0) {
        p.status = "sold_out";
      }
    });
  }

  private startSimulationLoop() {
    if (this.simulationIntervalStarted) return;
    this.simulationIntervalStarted = true;

    // Run every 5 seconds to simulate active pressure
    setInterval(() => {
      try {
        this.cleanupExpiredHolds();
        this.simulateCompetitors();
      } catch (err) {
        console.error("Simulation error:", err);
      }
    }, 5000);
  }

  private simulateCompetitors() {
    const now = Date.now();
    
    this.products.forEach(p => {
      // Small fluctuation in watcher count
      const drift = Math.floor(Math.random() * 9) - 4; // -4 to +4
      p.watchers = Math.max(5, p.watchers + drift);

      // Only compete for live items with stock
      if (p.status === "live" && p.currentStock > 0) {
        // High watchers means higher chance of stock drop
        const purchaseChance = Math.min(0.25, (p.watchers / 1200));
        if (Math.random() < purchaseChance) {
          const buyQty = 1;
          p.currentStock = Math.max(0, p.currentStock - buyQty);
          
          if (p.currentStock === 0) {
            p.status = "sold_out";
          }
          console.log(`[SIMULATION] Stock decrease: 1x ${p.name}. Stock left: ${p.currentStock}`);
        }
      }
    });
  }

  public getProducts(): Product[] {
    this.cleanupExpiredHolds();
    return this.products;
  }

  public getProduct(id: string): Product | undefined {
    this.cleanupExpiredHolds();
    return this.products.find(p => p.id === id);
  }

  public getHolds(sessionId: string): Hold[] {
    this.cleanupExpiredHolds();
    return this.holds.filter(h => h.sessionId === sessionId);
  }

  public holdProduct(productId: string, quantity: number, sessionId: string): Hold {
    this.cleanupExpiredHolds();
    const product = this.products.find(p => p.id === productId);

    if (!product) {
      throw new Error("Product not found");
    }

    if (product.status !== "live") {
      if (product.status === "upcoming") {
        throw new Error("This product drop has not started yet");
      } else {
        throw new Error("Product is sold out");
      }
    }

    if (product.currentStock < quantity) {
      throw new Error(`Insufficient stock. Only ${product.currentStock} units left.`);
    }

    product.currentStock -= quantity;
    if (product.currentStock <= 0) {
      product.status = "sold_out";
    }

    const hold: Hold = {
      id: `hold-${Math.random().toString(36).substring(2, 11)}`,
      productId,
      quantity,
      expiresAt: Date.now() + 60 * 1000,
      sessionId
    };

    this.holds.push(hold);
    return hold;
  }

  public releaseHold(holdId: string, sessionId: string): void {
    const holdIdx = this.holds.findIndex(h => h.id === holdId && h.sessionId === sessionId);
    if (holdIdx === -1) {
      throw new Error("Reservation hold not found or already expired");
    }

    const hold = this.holds[holdIdx];
    const product = this.products.find(p => p.id === hold.productId);
    
    if (product) {
      product.currentStock += hold.quantity;
      if (product.currentStock > 0 && product.status === "sold_out") {
        product.status = "live";
      }
    }

    this.holds.splice(holdIdx, 1);
  }

  public checkout(sessionId: string): Order {
    this.cleanupExpiredHolds();
    const userHolds = this.holds.filter(h => h.sessionId === sessionId);

    if (userHolds.length === 0) {
      throw new Error("Your cart is empty or your reservation holds have expired.");
    }

    const items = userHolds.map(hold => {
      const product = this.products.find(p => p.id === hold.productId);
      if (!product) {
        throw new Error(`Product metadata missing for hold: ${hold.productId}`);
      }
      return {
        productId: hold.productId,
        name: product.name,
        price: product.price,
        quantity: hold.quantity
      };
    });

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order: Order = {
      id: `order-${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
      items,
      total,
      createdAt: Date.now()
    };

    this.holds = this.holds.filter(h => h.sessionId !== sessionId);
    this.orders.push(order);
    return order;
  }
}

// Global Singleton
const globalForDb = global as unknown as { database: Database };
export const db = globalForDb.database || new Database();
if (process.env.NODE_ENV !== "production") globalForDb.database = db;
