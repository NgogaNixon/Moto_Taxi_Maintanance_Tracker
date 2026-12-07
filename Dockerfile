FROM node:20 AS web
WORKDIR /web
COPY motocare-web/package*.json ./
RUN npm ci
COPY motocare-web/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS api
WORKDIR /src
COPY MotoCare.Api/MotoCare.Api.csproj MotoCare.Api/
RUN dotnet restore MotoCare.Api/MotoCare.Api.csproj
COPY MotoCare.Api/ MotoCare.Api/
RUN dotnet publish MotoCare.Api/MotoCare.Api.csproj -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=api /app ./
COPY --from=web /web/dist ./wwwroot
ENV ASPNETCORE_HTTP_PORTS=8080
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
EXPOSE 8080
ENTRYPOINT ["dotnet", "MotoCare.Api.dll"]
