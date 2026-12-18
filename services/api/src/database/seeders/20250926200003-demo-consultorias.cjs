module.exports = {
    async up(queryInterface, Sequelize) {
        // Verificar si ya existen consultorias de demostración
        const existingConsultorias = await queryInterface.sequelize.query(
            'SELECT id FROM consultorias WHERE id IN (:ids)',
            {
                replacements: {
                    ids: [
                        '550e8400-e29b-41d4-a716-446655440101',
                        '550e8400-e29b-41d4-a716-446655440102',
                        '550e8400-e29b-41d4-a716-446655440103',
                        '550e8400-e29b-41d4-a716-446655440104',
                        '550e8400-e29b-41d4-a716-446655440105'
                    ]
                },
                type: Sequelize.QueryTypes.SELECT
            }
        );

        if (existingConsultorias.length > 0) {
            console.log('⚠️  Las consultorias ya existen en el sistema, omitiendo creación');
            return;
        }

        await queryInterface.bulkInsert('consultorias', [
            {
                id: '550e8400-e29b-41d4-a716-446655440101',
                user_id: '550e8400-e29b-41d4-a716-446655440001',
                first_name: 'Juan Carlos',
                last_name: 'Pérez',
                email: 'juan.perez@empresa.com',
                phone: '+5491123456789',
                industry: 'Manufactura',
                company: 'Industrias Pérez SA',
                consultation_type: 'Facturacion electronica',
                message: 'Necesito implementar facturación electrónica en mi empresa manufacturera. Tenemos aproximadamente 200 facturas mensuales y queremos automatizar el proceso.',
                contact_by_phone: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440102',
                user_id: '550e8400-e29b-41d4-a716-446655440002',
                first_name: 'María Elena',
                last_name: 'González',
                email: 'maria.gonzalez@comercial.com',
                phone: '+5491198765432',
                industry: 'Comercio',
                company: 'Comercial González',
                consultation_type: 'Contabilidad',
                message: 'Requiero asesoramiento contable para el cierre del ejercicio fiscal. Mi empresa es una comercializadora de productos alimenticios.',
                contact_by_phone: false,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440103',
                user_id: '550e8400-e29b-41d4-a716-446655440001',
                first_name: 'Roberto',
                last_name: 'Martínez',
                email: 'roberto.martinez@servicios.com',
                phone: '+5491187654321',
                industry: 'Servicios',
                company: 'Servicios Integrales Martínez',
                consultation_type: 'Recursos Humanos',
                message: 'Necesito consultoría sobre liquidación de sueldos y cargas sociales. Tengo 15 empleados y quiero asegurarme de cumplir con todas las obligaciones laborales.',
                contact_by_phone: true,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440104',
                user_id: '550e8400-e29b-41d4-a716-446655440002',
                first_name: 'Ana',
                last_name: 'López',
                email: 'ana.lopez@tecnologia.com',
                phone: null,
                industry: 'Tecnología',
                company: 'TechSolutions',
                consultation_type: 'Impuestos',
                message: 'Consulta sobre régimen tributario para empresa de software. Queremos conocer los beneficios fiscales disponibles para el sector tecnológico.',
                contact_by_phone: false,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                id: '550e8400-e29b-41d4-a716-446655440105',
                user_id: '550e8400-e29b-41d4-a716-446655440001',
                first_name: 'Carlos',
                last_name: 'Rodríguez',
                email: 'carlos.rodriguez@construccion.com',
                phone: '+5491176543210',
                industry: 'Construcción',
                company: 'Constructora Rodríguez',
                consultation_type: 'Legal',
                message: 'Necesito asesoramiento legal para constitución de una nueva sociedad. Queremos expandir nuestro negocio de construcción y necesitamos la estructura jurídica adecuada.',
                contact_by_phone: true,
                created_at: new Date(),
                updated_at: new Date()
            }
        ], {});
        
        console.log('✅ Creadas 5 consultorias de demostración');
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('consultorias', {
            id: [
                '550e8400-e29b-41d4-a716-446655440101',
                '550e8400-e29b-41d4-a716-446655440102',
                '550e8400-e29b-41d4-a716-446655440103',
                '550e8400-e29b-41d4-a716-446655440104',
                '550e8400-e29b-41d4-a716-446655440105'
            ]
        }, {});
    }
};