const address = {
  type: 'object',
  properties: {
    street: { type: 'string' },
    number: { type: 'string' },
    postal: { type: 'string' },
    city: { type: 'string' },
    province: { type: 'string' }
  }
};

const paginationResponse = {
  type: 'object',
  properties: {
    data: { type: 'array', items: {} },
    currentPage: { type: 'integer' },
    totalPages: { type: 'integer' },
    totalItems: { type: 'integer' }
  }
};

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'BildyApp API',
    version: '2.0.0',
    description: 'API REST para la gestion de albaranes (Practica final - Programacion Web 2)'
  },
  servers: [
    { url: 'http://localhost:3000', description: 'Local' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'boolean', example: true },
          message: { type: 'string' }
        }
      },
      Address: address,
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          lastName: { type: 'string' },
          role: { type: 'string', enum: ['user', 'admin', 'guest'] },
          verified: { type: 'boolean' },
          company: { type: 'string' }
        }
      },
      Company: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          cif: { type: 'string' },
          address: { $ref: '#/components/schemas/Address' },
          owner: { type: 'string' }
        }
      },
      Client: {
        type: 'object',
        required: ['name', 'cif'],
        properties: {
          _id: { type: 'string' },
          name: { type: 'string', example: 'Constructora Garcia SL' },
          cif: { type: 'string', example: 'B12345678' },
          email: { type: 'string', format: 'email' },
          phone: { type: 'string' },
          address: { $ref: '#/components/schemas/Address' },
          deleted: { type: 'boolean' }
        }
      },
      Project: {
        type: 'object',
        required: ['name', 'projectCode', 'client'],
        properties: {
          _id: { type: 'string' },
          name: { type: 'string', example: 'Reforma oficina central' },
          projectCode: { type: 'string', example: 'P-2026-001' },
          client: { type: 'string' },
          email: { type: 'string', format: 'email' },
          notes: { type: 'string' },
          active: { type: 'boolean' },
          deleted: { type: 'boolean' },
          address: { $ref: '#/components/schemas/Address' }
        }
      },
      DeliveryNote: {
        type: 'object',
        required: ['client', 'project', 'format'],
        properties: {
          _id: { type: 'string' },
          client: { type: 'string' },
          project: { type: 'string' },
          format: { type: 'string', enum: ['material', 'hours'] },
          description: { type: 'string' },
          workDate: { type: 'string', format: 'date-time' },
          material: { type: 'string' },
          quantity: { type: 'number' },
          unit: { type: 'string' },
          hours: { type: 'number' },
          workers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                hours: { type: 'number' }
              }
            }
          }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'System' },
    { name: 'User' },
    { name: 'Client' },
    { name: 'Project' },
    { name: 'DeliveryNote' }
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        security: [],
        summary: 'Estado del servicio',
        responses: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                example: { status: 'ok', db: 'connected', uptime: 12.5, timestamp: '2026-05-05T10:00:00.000Z' }
              }
            }
          }
        }
      }
    },
    
    '/api/user/login': {
      post: {
        tags: ['User'],
        security: [],
        summary: 'Login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Token JWT' },
          401: { description: 'No autorizado' }
        }
      }
    },
    '/api/user': {
      get: {
        tags: ['User'],
        summary: 'Usuario autenticado',
        responses: {
          200: { description: 'Usuario con company populada', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          401: { description: 'No autorizado' }
        }
      },
      delete: {
        tags: ['User'],
        summary: 'Eliminar usuario (soft / hard)',
        parameters: [{ name: 'soft', in: 'query', schema: { type: 'boolean' }, description: 'true = soft delete, omitir = hard delete' }],
        responses: { 200: { description: 'Eliminado' } }
      }
    },
    '/api/user/validation': {
      put: {
        tags: ['User'],
        summary: 'Validar email con codigo de verificacion',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['code'],
                properties: {
                  code: { type: 'string', example: '123456', minLength: 6, maxLength: 6 }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Email verificado correctamente' },
          400: { description: 'Codigo incorrecto' },
          429: { description: 'Intentos agotados' }
        }
      }
    },
    '/api/user/register': {
      post: {
        tags: ['User'],
        security: [],
        summary: 'Registro de usuario',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Usuario creado, tokens generados' },
          400: { description: 'Datos invalidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          409: { description: 'Email ya existe' }
        }
      },
      put: {
        tags: ['User'],
        summary: 'Onboarding: datos personales',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'lastName', 'nif'],
                properties: {
                  name: { type: 'string', example: 'Juan' },
                  lastName: { type: 'string', example: 'Garcia' },
                  nif: { type: 'string', example: '12345678A' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Datos actualizados', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          400: { description: 'Datos invalidos' }
        }
      }
    },
    '/api/user/company': {
      patch: {
        tags: ['User'],
        summary: 'Onboarding: datos de compania (empresa o autonomo)',
        description: 'Si isFreelance=true, se crea la compania con los datos del usuario. Si isFreelance=false, se requiere name, cif y address.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['isFreelance'],
                properties: {
                  isFreelance: { type: 'boolean' },
                  name: { type: 'string', example: 'Mi Empresa SL' },
                  cif: { type: 'string', example: 'B12345678' },
                  address: { $ref: '#/components/schemas/Address' }
                }
              },
              examples: {
                empresa: {
                  summary: 'Empresa',
                  value: { isFreelance: false, name: 'Mi Empresa SL', cif: 'B12345678', address: { street: 'Calle Mayor', number: '10', postal: '28001', city: 'Madrid', province: 'Madrid' } }
                },
                autonomo: {
                  summary: 'Autonomo',
                  value: { isFreelance: true }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Unido a compania existente' },
          201: { description: 'Compania creada' }
        }
      }
    },
    '/api/user/logo': {
      patch: {
        tags: ['User'],
        summary: 'Subir logo de la compania',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  logo: { type: 'string', format: 'binary' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Logo actualizado' },
          400: { description: 'Sin imagen o formato no soportado' }
        }
      }
    },
    '/api/user/refresh': {
      post: {
        tags: ['User'],
        security: [],
        summary: 'Renovar tokens (rotacion)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Nuevos tokens', content: { 'application/json': { schema: { type: 'object', properties: { accessToken: { type: 'string' }, refreshToken: { type: 'string' } } } } } },
          401: { description: 'Token invalido o expirado' }
        }
      }
    },
    '/api/user/logout': {
      post: {
        tags: ['User'],
        summary: 'Cerrar sesion (invalida refresh token)',
        responses: {
          200: { description: 'Sesion cerrada' }
        }
      }
    },
    '/api/user/password': {
      put: {
        tags: ['User'],
        summary: 'Cambiar contrasena',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: { type: 'string' },
                  newPassword: { type: 'string', minLength: 8 }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Contrasena actualizada' },
          400: { description: 'La nueva no puede ser igual a la actual' },
          401: { description: 'Contrasena actual incorrecta' }
        }
      }
    },
    '/api/user/invite': {
      post: {
        tags: ['User'],
        summary: 'Invitar companero (solo admin)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name', 'lastName'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  name: { type: 'string' },
                  lastName: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Usuario invitado con rol guest' },
          400: { description: 'Sin compania asociada' },
          403: { description: 'Solo admin' },
          409: { description: 'Email ya existe' }
        }
      }
    },
    '/api/client': {
      get: {
        tags: ['Client'],
        summary: 'Lista clientes paginada',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string' } }
        ],
        responses: {
          200: { description: 'Lista paginada', content: { 'application/json': { schema: paginationResponse } } },
          401: { description: 'No autorizado' }
        }
      },
      post: {
        tags: ['Client'],
        summary: 'Crear cliente',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Client' } } } },
        responses: {
          201: { description: 'Creado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Client' } } } },
          400: { description: 'Datos invalidos' },
          409: { description: 'CIF duplicado' }
        }
      }
    },
    '/api/client/archived': {
      get: { tags: ['Client'], summary: 'Clientes archivados', responses: { 200: { description: 'Lista' } } }
    },
    '/api/client/{id}': {
      get: {
        tags: ['Client'],
        summary: 'Obtener cliente',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'OK' }, 404: { description: 'No encontrado' } }
      },
      put: {
        tags: ['Client'],
        summary: 'Actualizar cliente',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Client' } } } },
        responses: { 200: { description: 'OK' }, 404: { description: 'No encontrado' } }
      },
      delete: {
        tags: ['Client'],
        summary: 'Borrar cliente (hard / soft)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'soft', in: 'query', schema: { type: 'boolean' } }
        ],
        responses: { 200: { description: 'OK' }, 404: { description: 'No encontrado' } }
      }
    },
    '/api/client/{id}/restore': {
      patch: {
        tags: ['Client'],
        summary: 'Restaurar cliente archivado',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'OK' }, 404: { description: 'No encontrado' } }
      }
    },
    '/api/project': {
      get: {
        tags: ['Project'],
        summary: 'Lista proyectos paginada',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'client', in: 'query', schema: { type: 'string' } },
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'active', in: 'query', schema: { type: 'boolean' } },
          { name: 'sort', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'Lista paginada', content: { 'application/json': { schema: paginationResponse } } } }
      },
      post: {
        tags: ['Project'],
        summary: 'Crear proyecto',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Project' } } } },
        responses: { 201: { description: 'Creado' }, 409: { description: 'Codigo duplicado' } }
      }
    },
    '/api/project/archived': {
      get: { tags: ['Project'], summary: 'Proyectos archivados', responses: { 200: { description: 'Lista' } } }
    },
    '/api/project/{id}': {
      get: { tags: ['Project'], summary: 'Obtener proyecto', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' }, 404: { description: 'No encontrado' } } },
      put: { tags: ['Project'], summary: 'Actualizar proyecto', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Project' } } } }, responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Project'], summary: 'Borrar proyecto', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'soft', in: 'query', schema: { type: 'boolean' } }], responses: { 200: { description: 'OK' } } }
    },
    '/api/project/{id}/restore': {
      patch: { tags: ['Project'], summary: 'Restaurar proyecto', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } }
    },
    '/api/deliverynote': {
      get: {
        tags: ['DeliveryNote'],
        summary: 'Lista albaranes',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'project', in: 'query', schema: { type: 'string' } },
          { name: 'client', in: 'query', schema: { type: 'string' } },
          { name: 'format', in: 'query', schema: { type: 'string', enum: ['material', 'hours'] } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: { 200: { description: 'OK' } }
      },
      post: {
        tags: ['DeliveryNote'],
        summary: 'Crear albaran',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/DeliveryNote' } } } },
        responses: { 201: { description: 'Creado' }, 400: { description: 'Datos invalidos' } }
      }
    },
    '/api/deliverynote/{id}': {
      get: { tags: ['DeliveryNote'], summary: 'Obtener albaran', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' }, 404: { description: 'No encontrado' } } },
      delete: { tags: ['DeliveryNote'], summary: 'Borrar albaran', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } }
    },
    '/api/deliverynote/pdf/{id}': {
      get: {
        tags: ['DeliveryNote'],
        summary: 'Descargar albaran en PDF',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'PDF', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } } }
      }
    }
  }
};

export default swaggerSpec;
