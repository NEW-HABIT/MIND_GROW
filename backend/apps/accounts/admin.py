from django.contrib import admin
from .models import ChildProfile, ConsentRecord, User

admin.site.register(User)
admin.site.register(ChildProfile)
admin.site.register(ConsentRecord)
