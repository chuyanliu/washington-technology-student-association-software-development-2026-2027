import vuetify from 'eslint-config-vuetify'

export default vuetify({
  ts: true,
  rules: {
    'vue/component-name-in-template-casing': ['error', 'PascalCase', {
      registeredComponentsOnly: false,
    }],
  }
})
