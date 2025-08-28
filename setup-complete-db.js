import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const createTables = async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('🔗 Conectado a PostgreSQL en Railway');

    // 1. Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        full_name TEXT,
        api_key TEXT NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT NOW(),
        stripe_customer_id TEXT,
        stripe_subscription_id TEXT
      );
    `);

    // 2. Integrations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS integrations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        api_key TEXT NOT NULL UNIQUE,
        theme_color TEXT DEFAULT '#3B82F6',
        position TEXT DEFAULT 'bottom-right',
        active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        visitor_count INTEGER DEFAULT 0,
        bot_behavior TEXT DEFAULT 'Sé amable y profesional, responde de manera precisa a las preguntas sobre el sitio web.',
        documents_data JSON DEFAULT '[]',
        widget_type TEXT DEFAULT 'bubble',
        ignored_sections JSONB DEFAULT '[]',
        description TEXT,
        ignored_sections_text TEXT,
        customization JSON,
        language TEXT DEFAULT 'es',
        text_color TEXT DEFAULT 'auto'
      );
    `);

    // 3. Conversations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        integration_id INTEGER REFERENCES integrations(id),
        visitor_id TEXT,
        title TEXT,
        resolved BOOLEAN DEFAULT false,
        duration INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 4. Messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER REFERENCES conversations(id),
        content TEXT NOT NULL,
        role TEXT NOT NULL,
        timestamp TIMESTAMP DEFAULT NOW()
      );
    `);

    // 5. Automations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS automations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        name TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'active',
        config JSON NOT NULL,
        processed_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        last_modified TIMESTAMP DEFAULT NOW()
      );
    `);

    // 6. Settings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS settings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        assistant_name TEXT DEFAULT 'AIPPS Assistant',
        default_greeting TEXT DEFAULT '👋 Hi there! I''m AIPPS, your AI assistant. How can I help you today?',
        show_availability BOOLEAN DEFAULT true,
        avatar_url TEXT,
        user_bubble_color TEXT DEFAULT '#3B82F6',
        assistant_bubble_color TEXT DEFAULT '#E5E7EB',
        font TEXT DEFAULT 'inter',
        conversation_style TEXT DEFAULT 'professional',
        knowledge_base TEXT DEFAULT 'default',
        enable_learning BOOLEAN DEFAULT true,
        email_notification_address TEXT,
        welcome_page_chat_enabled BOOLEAN DEFAULT true,
        welcome_page_chat_greeting TEXT DEFAULT '👋 ¡Hola! Soy AIPPS, tu asistente de IA. ¿En qué puedo ayudarte hoy?',
        welcome_page_chat_bubble_color TEXT DEFAULT '#111827',
        welcome_page_chat_text_color TEXT DEFAULT '#FFFFFF',
        welcome_page_chat_behavior TEXT DEFAULT 'Sé amable, informativo y conciso al responder preguntas sobre AIPPS y sus características.',
        welcome_page_chat_scraping_enabled BOOLEAN DEFAULT false,
        welcome_page_chat_scraping_depth INTEGER DEFAULT 5,
        welcome_page_chat_scraping_data TEXT
      );
    `);

    // 7. Sites content table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sites_content (
        id SERIAL PRIMARY KEY,
        integration_id INTEGER NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        title TEXT,
        content TEXT NOT NULL,
        last_updated TIMESTAMP DEFAULT NOW()
      );
    `);

    // 8. Subscriptions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        stripe_customer_id TEXT,
        stripe_price_id TEXT,
        stripe_subscription_id TEXT,
        status TEXT NOT NULL DEFAULT 'inactive',
        tier TEXT NOT NULL DEFAULT 'free',
        interactions_limit INTEGER NOT NULL DEFAULT 20,
        interactions_used INTEGER NOT NULL DEFAULT 0,
        start_date TIMESTAMP,
        end_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 9. Discount codes table
    await client.query(`
      CREATE TABLE IF NOT EXISTS discount_codes (
        id SERIAL PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        discount_percentage INTEGER NOT NULL,
        applicable_tier TEXT NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        expires_at TIMESTAMP,
        usage_limit INTEGER,
        usage_count INTEGER NOT NULL DEFAULT 0
      );
    `);

    // 10. Pricing plans table
    await client.query(`
      CREATE TABLE IF NOT EXISTS pricing_plans (
        id SERIAL PRIMARY KEY,
        plan_id TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price INTEGER NOT NULL,
        price_display TEXT NOT NULL,
        currency TEXT NOT NULL DEFAULT 'cad',
        interval TEXT NOT NULL DEFAULT 'month',
        features JSON NOT NULL,
        tier TEXT NOT NULL,
        interactions_limit INTEGER NOT NULL,
        is_annual BOOLEAN DEFAULT false,
        discount INTEGER,
        popular BOOLEAN DEFAULT false,
        available BOOLEAN DEFAULT true,
        stripe_product_id VARCHAR,
        stripe_price_id VARCHAR,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 11. Forms table
    await client.query(`
      CREATE TABLE IF NOT EXISTS forms (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        title TEXT NOT NULL,
        description TEXT,
        slug TEXT NOT NULL UNIQUE,
        type TEXT DEFAULT 'standard',
        published BOOLEAN DEFAULT false,
        structure JSONB NOT NULL,
        styling JSONB,
        settings JSONB,
        language TEXT DEFAULT 'es',
        response_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 12. Form templates table
    await client.query(`
      CREATE TABLE IF NOT EXISTS form_templates (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        type TEXT NOT NULL,
        thumbnail TEXT,
        structure JSONB NOT NULL,
        styling JSONB,
        settings JSONB,
        is_default BOOLEAN DEFAULT false,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 13. Form responses table
    await client.query(`
      CREATE TABLE IF NOT EXISTS form_responses (
        id SERIAL PRIMARY KEY,
        form_id INTEGER REFERENCES forms(id) ON DELETE CASCADE,
        data JSONB NOT NULL,
        metadata JSONB,
        submitted_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 14. Appointments table  
    await client.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id SERIAL PRIMARY KEY,
        integration_id INTEGER NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
        conversation_id INTEGER REFERENCES conversations(id) ON DELETE CASCADE,
        visitor_name TEXT NOT NULL,
        visitor_email TEXT NOT NULL,
        purpose TEXT NOT NULL,
        appointment_date DATE NOT NULL,
        appointment_time TIME NOT NULL,
        duration INTEGER DEFAULT 30,
        status TEXT DEFAULT 'pending',
        calendar_event_id TEXT,
        calendar_provider TEXT,
        notes TEXT,
        reminder_sent BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 15. Calendar tokens table
    await client.query(`
      CREATE TABLE IF NOT EXISTS calendar_tokens (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider TEXT NOT NULL,
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 16. Welcome messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS welcome_messages (
        id SERIAL PRIMARY KEY,
        message_text TEXT NOT NULL,
        message_text_fr TEXT,
        message_text_en TEXT,
        message_type TEXT NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        expires_at TIMESTAMP NOT NULL,
        order_index INTEGER NOT NULL
      );
    `);

    // 17. Documents table (existente en la DB actual)
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        integration_id INTEGER REFERENCES integrations(id),
        filename VARCHAR,
        original_name VARCHAR,
        content TEXT,
        content_type VARCHAR,
        file_size INTEGER,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 18. Site content table (versión alternativa existente)
    await client.query(`
      CREATE TABLE IF NOT EXISTS site_content (
        id SERIAL PRIMARY KEY,
        integration_id INTEGER REFERENCES integrations(id),
        url VARCHAR,
        title VARCHAR,
        content TEXT,
        meta_description TEXT,
        scraped_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 19. Marketing campaigns table
    await client.query(`
      CREATE TABLE IF NOT EXISTS marketing_campaigns (
        id SERIAL PRIMARY KEY,
        name VARCHAR NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        start_date TIMESTAMPTZ,
        end_date TIMESTAMPTZ,
        max_subscribers INTEGER,
        current_subscribers INTEGER DEFAULT 0,
        campaign_type VARCHAR,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 20. Campaign discounts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_discounts (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES marketing_campaigns(id),
        plan_id VARCHAR,
        monthly_discount_percent INTEGER,
        annual_discount_percent INTEGER,
        promotional_months INTEGER,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 21. Promotional messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS promotional_messages (
        id SERIAL PRIMARY KEY,
        campaign_id INTEGER REFERENCES marketing_campaigns(id),
        message_text TEXT NOT NULL,
        message_type VARCHAR,
        is_active BOOLEAN DEFAULT true,
        display_order INTEGER,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        language VARCHAR DEFAULT 'es'
      );
    `);

    // 22. Pending automation commands table
    await client.query(`
      CREATE TABLE IF NOT EXISTS pending_automation_commands (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        command_type TEXT NOT NULL,
        payload JSONB,
        status TEXT DEFAULT 'pending',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        delivered_at TIMESTAMPTZ,
        processed_at TIMESTAMPTZ,
        error_message TEXT
      );
    `);

    console.log('✅ Todas las 22 tablas creadas exitosamente');

  } catch (error) {
    console.error('❌ Error al crear tablas:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
};

// Ejecutar solo si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  createTables().catch(console.error);
}

export { createTables };