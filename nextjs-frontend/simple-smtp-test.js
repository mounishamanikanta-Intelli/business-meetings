const nodemailer = require('nodemailer');

// Test SMTP credentials directly
async function testSMTP() {
  console.log('🧪 Testing SMTP credentials directly...');
  
  const configs = [
    {
      name: 'Hostinger SSL (465) - Standard',
      config: {
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true,
        auth: {
          user: 'contactus@intelliglobalconferences.com',
          pass: 'Muni@12345m'
        },
        tls: {
          rejectUnauthorized: false
        }
      }
    },
    {
      name: 'Hostinger TLS (587) - Standard',
      config: {
        host: 'smtp.hostinger.com',
        port: 587,
        secure: false,
        auth: {
          user: 'contactus@intelliglobalconferences.com',
          pass: 'Muni@12345m'
        },
        tls: {
          rejectUnauthorized: false
        }
      }
    },
    {
      name: 'Hostinger Alternative Host (mail)',
      config: {
        host: 'mail.intelliglobalconferences.com',
        port: 465,
        secure: true,
        auth: {
          user: 'contactus@intelliglobalconferences.com',
          pass: 'Muni@12345m'
        },
        tls: {
          rejectUnauthorized: false
        }
      }
    },
    {
      name: 'Hostinger Alternative Host (mail) TLS',
      config: {
        host: 'mail.intelliglobalconferences.com',
        port: 587,
        secure: false,
        auth: {
          user: 'contactus@intelliglobalconferences.com',
          pass: 'Muni@12345m'
        },
        tls: {
          rejectUnauthorized: false
        }
      }
    },
    {
      name: 'Gmail SMTP (if forwarding is set up)',
      config: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'contactus@intelliglobalconferences.com',
          pass: 'Muni@12345m'
        },
        tls: {
          rejectUnauthorized: false
        }
      }
    }
  ];

  for (const { name, config } of configs) {
    console.log(`\n🔧 Testing: ${name}`);
    console.log(`📧 Host: ${config.host}:${config.port} (secure: ${config.secure})`);
    
    try {
      const transporter = nodemailer.createTransport(config);
      
      console.log('🔗 Verifying connection...');
      await transporter.verify();
      console.log('✅ Connection verified!');
      
      console.log('📤 Sending test email...');
      const result = await transporter.sendMail({
        from: `"Test" <${config.auth.user}>`,
        to: 'contactus@intelliglobalconferences.com',
        subject: '🧪 SMTP Test - ' + name,
        text: 'This is a test email to verify SMTP configuration.',
        html: '<p>This is a test email to verify SMTP configuration.</p>'
      });
      
      console.log('✅ Email sent successfully!');
      console.log('📧 Message ID:', result.messageId);
      console.log(`\n🎉 SUCCESS: ${name} is working!`);
      return true;
      
    } catch (error) {
      console.log('❌ Failed:', error.message);
      console.log('❌ Code:', error.code);
      console.log('❌ Response:', error.response);
    }
  }
  
  console.log('\n❌ All configurations failed!');
  return false;
}

testSMTP().catch(console.error);
