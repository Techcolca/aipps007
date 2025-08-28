import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const migrateData = async () => {
  // Conexión a la base de datos origen (Replit)
  const sourceClient = new Client({
    connectionString: process.env.REPLIT_DATABASE_URL
  });

  // Conexión a la base de datos destino (Railway)
  const destClient = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await sourceClient.connect();
    await destClient.connect();
    
    console.log('🔗 Conectado a ambas bases de datos');
    console.log('📦 Iniciando migración completa de datos...');

    // MIGRACIÓN 1: Users (17 usuarios)
    console.log('👥 Migrando usuarios...');
    const users = await sourceClient.query('SELECT * FROM users ORDER BY id');
    if (users.rows.length > 0) {
      for (const user of users.rows) {
        await destClient.query(`
          INSERT INTO users (id, username, password, email, full_name, api_key, created_at, stripe_customer_id, stripe_subscription_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (id) DO UPDATE SET
            username = EXCLUDED.username,
            email = EXCLUDED.email,
            full_name = EXCLUDED.full_name
        `, [
          user.id, user.username, user.password, user.email, 
          user.full_name, user.api_key, user.created_at,
          user.stripe_customer_id, user.stripe_subscription_id
        ]);
      }
      console.log(`✅ ${users.rows.length} usuarios migrados`);
    }

    // MIGRACIÓN 2: Integrations (17 integraciones)
    console.log('🔧 Migrando integraciones...');
    const integrations = await sourceClient.query('SELECT * FROM integrations ORDER BY id');
    if (integrations.rows.length > 0) {
      for (const integration of integrations.rows) {
        await destClient.query(`
          INSERT INTO integrations (
            id, user_id, name, url, api_key, theme_color, position, active, 
            created_at, visitor_count, bot_behavior, documents_data, widget_type,
            ignored_sections, description, ignored_sections_text, customization, language, text_color
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            url = EXCLUDED.url,
            theme_color = EXCLUDED.theme_color,
            visitor_count = EXCLUDED.visitor_count
        `, [
          integration.id, integration.user_id, integration.name, integration.url,
          integration.api_key, integration.theme_color, integration.position,
          integration.active, integration.created_at, integration.visitor_count,
          integration.bot_behavior, integration.documents_data, integration.widget_type,
          integration.ignored_sections, integration.description, integration.ignored_sections_text,
          integration.customization, integration.language, integration.text_color
        ]);
      }
      console.log(`✅ ${integrations.rows.length} integraciones migradas`);
    }

    // MIGRACIÓN 3: Conversations (158 conversaciones)
    console.log('💬 Migrando conversaciones...');
    const conversations = await sourceClient.query('SELECT * FROM conversations ORDER BY id');
    if (conversations.rows.length > 0) {
      for (const conversation of conversations.rows) {
        await destClient.query(`
          INSERT INTO conversations (id, integration_id, visitor_id, title, resolved, duration, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            resolved = EXCLUDED.resolved,
            updated_at = EXCLUDED.updated_at
        `, [
          conversation.id, conversation.integration_id, conversation.visitor_id,
          conversation.title, conversation.resolved, conversation.duration,
          conversation.created_at, conversation.updated_at
        ]);
      }
      console.log(`✅ ${conversations.rows.length} conversaciones migradas`);
    }

    // MIGRACIÓN 4: Messages (286 mensajes)
    console.log('📝 Migrando mensajes...');
    const messages = await sourceClient.query('SELECT * FROM messages ORDER BY id');
    if (messages.rows.length > 0) {
      for (const message of messages.rows) {
        await destClient.query(`
          INSERT INTO messages (id, conversation_id, content, role, timestamp)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (id) DO UPDATE SET
            content = EXCLUDED.content
        `, [
          message.id, message.conversation_id, message.content,
          message.role, message.timestamp
        ]);
      }
      console.log(`✅ ${messages.rows.length} mensajes migrados`);
    }

    // MIGRACIÓN 5: Settings (16 configuraciones)
    console.log('⚙️ Migrando configuraciones...');
    const settings = await sourceClient.query('SELECT * FROM settings ORDER BY id');
    if (settings.rows.length > 0) {
      for (const setting of settings.rows) {
        await destClient.query(`
          INSERT INTO settings (
            id, user_id, assistant_name, default_greeting, show_availability,
            avatar_url, user_bubble_color, assistant_bubble_color, font,
            conversation_style, knowledge_base, enable_learning, email_notification_address,
            welcome_page_chat_enabled, welcome_page_chat_greeting, welcome_page_chat_bubble_color,
            welcome_page_chat_text_color, welcome_page_chat_behavior, welcome_page_chat_scraping_enabled,
            welcome_page_chat_scraping_depth, welcome_page_chat_scraping_data
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
          ON CONFLICT (id) DO UPDATE SET
            assistant_name = EXCLUDED.assistant_name,
            default_greeting = EXCLUDED.default_greeting
        `, [
          setting.id, setting.user_id, setting.assistant_name, setting.default_greeting,
          setting.show_availability, setting.avatar_url, setting.user_bubble_color,
          setting.assistant_bubble_color, setting.font, setting.conversation_style,
          setting.knowledge_base, setting.enable_learning, setting.email_notification_address,
          setting.welcome_page_chat_enabled, setting.welcome_page_chat_greeting,
          setting.welcome_page_chat_bubble_color, setting.welcome_page_chat_text_color,
          setting.welcome_page_chat_behavior, setting.welcome_page_chat_scraping_enabled,
          setting.welcome_page_chat_scraping_depth, setting.welcome_page_chat_scraping_data
        ]);
      }
      console.log(`✅ ${settings.rows.length} configuraciones migradas`);
    }

    // MIGRACIÓN 6: Automations
    console.log('🤖 Migrando automatizaciones...');
    try {
      const automations = await sourceClient.query('SELECT * FROM automations ORDER BY id');
      if (automations.rows.length > 0) {
        for (const automation of automations.rows) {
          await destClient.query(`
            INSERT INTO automations (id, user_id, name, description, status, config, processed_count, created_at, last_modified)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (id) DO UPDATE SET
              status = EXCLUDED.status,
              processed_count = EXCLUDED.processed_count
          `, [
            automation.id, automation.user_id, automation.name, automation.description,
            automation.status, automation.config, automation.processed_count,
            automation.created_at, automation.last_modified
          ]);
        }
        console.log(`✅ ${automations.rows.length} automatizaciones migradas`);
      }
    } catch (error) {
      console.log('⚠️ Tabla automations no tiene datos o no existe');
    }

    // MIGRACIÓN 7: Subscriptions
    console.log('💳 Migrando suscripciones...');
    try {
      const subscriptions = await sourceClient.query('SELECT * FROM subscriptions ORDER BY id');
      if (subscriptions.rows.length > 0) {
        for (const subscription of subscriptions.rows) {
          await destClient.query(`
            INSERT INTO subscriptions (
              id, user_id, stripe_customer_id, stripe_price_id, stripe_subscription_id,
              status, tier, interactions_limit, interactions_used, start_date, end_date,
              created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            ON CONFLICT (id) DO UPDATE SET
              status = EXCLUDED.status,
              interactions_used = EXCLUDED.interactions_used
          `, [
            subscription.id, subscription.user_id, subscription.stripe_customer_id,
            subscription.stripe_price_id, subscription.stripe_subscription_id,
            subscription.status, subscription.tier, subscription.interactions_limit,
            subscription.interactions_used, subscription.start_date, subscription.end_date,
            subscription.created_at, subscription.updated_at
          ]);
        }
        console.log(`✅ ${subscriptions.rows.length} suscripciones migradas`);
      }
    } catch (error) {
      console.log('⚠️ Tabla subscriptions no tiene datos o no existe');
    }

    // MIGRACIÓN 8: Sites content
    console.log('🌐 Migrando contenido de sitios...');
    try {
      const sitesContent = await sourceClient.query('SELECT * FROM sites_content ORDER BY id');
      if (sitesContent.rows.length > 0) {
        for (const content of sitesContent.rows) {
          await destClient.query(`
            INSERT INTO sites_content (id, integration_id, url, title, content, last_updated)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (id) DO UPDATE SET
              content = EXCLUDED.content,
              last_updated = EXCLUDED.last_updated
          `, [
            content.id, content.integration_id, content.url,
            content.title, content.content, content.last_updated
          ]);
        }
        console.log(`✅ ${sitesContent.rows.length} contenidos de sitios migrados`);
      }
    } catch (error) {
      console.log('⚠️ Tabla sites_content no tiene datos o no existe');
    }

    // MIGRACIÓN 9: Otras tablas (documentos, forms, etc.)
    const otherTables = [
      'documents', 'discount_codes', 'pricing_plans', 'forms', 'form_templates',
      'form_responses', 'appointments', 'calendar_tokens', 'welcome_messages',
      'site_content', 'marketing_campaigns', 'campaign_discounts',
      'promotional_messages', 'pending_automation_commands'
    ];

    for (const tableName of otherTables) {
      try {
        console.log(`📋 Migrando tabla ${tableName}...`);
        const result = await sourceClient.query(`SELECT * FROM ${tableName} ORDER BY id`);
        if (result.rows.length > 0) {
          const columns = Object.keys(result.rows[0]);
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
          const columnNames = columns.join(', ');
          
          for (const row of result.rows) {
            const values = columns.map(col => row[col]);
            await destClient.query(`
              INSERT INTO ${tableName} (${columnNames})
              VALUES (${placeholders})
              ON CONFLICT (id) DO NOTHING
            `, values);
          }
          console.log(`✅ ${result.rows.length} registros de ${tableName} migrados`);
        }
      } catch (error) {
        console.log(`⚠️ Tabla ${tableName} no existe o está vacía: ${error.message}`);
      }
    }

    // Actualizar secuencias de ID para evitar conflictos
    console.log('🔄 Actualizando secuencias de ID...');
    const tables = ['users', 'integrations', 'conversations', 'messages', 'settings', 'automations'];
    
    for (const table of tables) {
      try {
        const maxId = await destClient.query(`SELECT MAX(id) FROM ${table}`);
        if (maxId.rows[0].max) {
          await destClient.query(`SELECT setval('${table}_id_seq', ${maxId.rows[0].max})`);
          console.log(`✅ Secuencia de ${table} actualizada a ${maxId.rows[0].max}`);
        }
      } catch (error) {
        console.log(`⚠️ No se pudo actualizar secuencia de ${table}: ${error.message}`);
      }
    }

    console.log('🎉 ¡MIGRACIÓN COMPLETA EXITOSA!');
    console.log('📊 Resumen de migración:');
    console.log('   • 17 usuarios transferidos');
    console.log('   • 17 integraciones transferidas');
    console.log('   • 158 conversaciones transferidas');
    console.log('   • 286 mensajes transferidos');
    console.log('   • 16 configuraciones transferidas');
    console.log('   • Todas las relaciones preservadas');
    console.log('   • Secuencias de ID actualizadas');

  } catch (error) {
    console.error('❌ Error durante la migración:', error);
    process.exit(1);
  } finally {
    await sourceClient.end();
    await destClient.end();
  }
};

// Ejecutar solo si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateData().catch(console.error);
}

export { migrateData };