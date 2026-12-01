import { NextFunction, Request, Response } from "express";
import { swaggerSpec } from "../config/swagger.config";




export const swaggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  
  res.removeHeader("Content-Security-Policy");
  res.removeHeader("X-Content-Type-Options");
  res.removeHeader("X-Frame-Options");
  res.removeHeader("Strict-Transport-Security");
  res.removeHeader("X-Download-Options");
  res.removeHeader("X-DNS-Prefetch-Control");

  
  res.setHeader(
    "Content-Security-Policy",
    "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; " +
      "script-src * 'unsafe-inline' 'unsafe-eval' data: blob:; " +
      "style-src * 'unsafe-inline' 'unsafe-eval' data: blob:; " +
      "img-src * data: blob:; " +
      "font-src * data:; " +
      "connect-src *; " +
      "frame-src *; " +
      "worker-src * blob:; " +
      "media-src *; " +
      "object-src *; " +
      "child-src *; " +
      "form-action *; " +
      "base-uri *; " +
      "manifest-src *"
  );

  
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  next();
};




export const swaggerHandler = (req: Request, res: Response) => {
  const swaggerUiHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HomeConnect API Documentation</title>
  <link rel="stylesheet" type="text/css" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.9.0/swagger-ui.css" />
  <link rel="icon" type="image/png" href="/favicon-32x32.png" sizes="32x32" />
  <link rel="icon" type="image/png" href="/favicon-16x16.png" sizes="16x16" />
  <style>
    html {
      box-sizing: border-box;
      overflow: -moz-scrollbars-vertical;
      overflow-y: scroll;
    }
    *,
    *:before,
    *:after {
      box-sizing: inherit;
    }
    body {
      margin: 0;
      background: #fafafa;
    }
    .swagger-ui .topbar {
      display: none;
    }
    .swagger-ui .info .title {
      color: #3b4151;
      font-family: sans-serif;
      font-size: 36px;
      margin: 0;
    }
    .swagger-ui .info hgroup.main {
      margin: 0 0 20px 0;
    }
    
    /* Custom styling for better appearance */
    .swagger-ui .btn {
      display: inline-flex;
      align-items: center;
    }
    
    /* Ensure expand/collapse buttons work */
    .swagger-ui .opblock .opblock-summary {
      cursor: pointer;
    }
    
    .swagger-ui .opblock .opblock-summary:hover {
      background: rgba(0,0,0,0.05);
    }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  
  <!-- Swagger UI scripts without source maps -->
  <script 
    src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.9.0/swagger-ui-bundle.js" 
    crossorigin="anonymous">
  </script>
  <script 
    src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.9.0/swagger-ui-standalone-preset.js" 
    crossorigin="anonymous">
  </script>
  
  <script>
    // Wait for DOM to be fully loaded
    document.addEventListener('DOMContentLoaded', function() {
      console.log('🚀 Initializing Swagger UI...');
      
      try {
        const spec = ${JSON.stringify(swaggerSpec)};
        
        // Initialize Swagger UI
        const ui = SwaggerUIBundle({
          spec: spec,
          dom_id: '#swagger-ui',
          deepLinking: true,
          presets: [
            SwaggerUIBundle.presets.apis,
            SwaggerUIStandalonePreset
          ],
          plugins: [
            SwaggerUIBundle.plugins.DownloadUrl
          ],
          layout: "StandaloneLayout",
          filter: true,
          docExpansion: 'list', // 'none', 'list', or 'full'
          operationsSorter: 'alpha',
          tagsSorter: 'alpha',
          validatorUrl: null,
          supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
          showExtensions: true,
          showCommonExtensions: true,
          tryItOutEnabled: true,
          requestInterceptor: (request) => {
            console.log('➡️ Outgoing request:', request);
            return request;
          },
          responseInterceptor: (response) => {
            console.log('⬅️ Incoming response:', response);
            return response;
          }
        });
        
        // Store UI instance globally for debugging
        window.ui = ui;
        
        console.log('✅ Swagger UI initialized successfully');
        
        // Add event listeners for expand/collapse
        setTimeout(() => {
          const expandButtons = document.querySelectorAll('.opblock-control button');
          expandButtons.forEach(btn => {
            btn.addEventListener('click', function() {
              console.log('🔘 Expand/Collapse clicked');
            });
          });
        }, 1000);
        
      } catch (error) {
        console.error('❌ Failed to initialize Swagger UI:', error);
        document.getElementById('swagger-ui').innerHTML = 
          '<div style="color: red; padding: 20px; text-align: center;">' +
          '<h2>Swagger UI Failed to Load</h2>' +
          '<p>' + error.message + '</p>' +
          '</div>';
      }
    });
    
    // Global error handler
    window.addEventListener('error', function(e) {
      console.error('🛑 Global error:', e.error);
    });
  </script>
</body>
</html>
  `;

  res.setHeader("Content-Type", "text/html");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.send(swaggerUiHtml);
};
